package portly

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/melvynx/code-os/internal/config"
	"github.com/melvynx/code-os/internal/model"
)

func accessPath(dataDir string, port int) string {
	return filepath.Join(dataDir, "app-access", strconv.Itoa(port))
}

// MarkAccess persists only the time of the last gateway request. No URL, client address or credentials.
func MarkAccess(dataDir string, port int) error {
	name := accessPath(dataDir, port)
	now := time.Now()
	if err := os.Chtimes(name, now, now); !errors.Is(err, os.ErrNotExist) {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(name), 0700); err != nil {
		return err
	}
	return os.WriteFile(name, nil, 0600)
}

type supervisor interface {
	Applications(context.Context) ([]model.Application, error)
	Stop(context.Context, string) error
}

func connectedPorts(ctx context.Context) (map[int]bool, error) {
	out, err := exec.CommandContext(ctx, "ss", "-Htn", "state", "established").Output()
	if err != nil {
		return nil, fmt.Errorf("inspect TCP connections: %w", err)
	}
	result := make(map[int]bool)
	for _, line := range strings.Split(string(out), "\n") {
		fields := strings.Fields(line)
		if len(fields) == 0 {
			continue
		}
		if len(fields) < 4 {
			return nil, errors.New("unexpected TCP connection record")
		}
		local := fields[2]
		i := strings.LastIndexByte(local, ':')
		port, err := strconv.Atoi(local[i+1:])
		if i < 0 || err != nil {
			return nil, errors.New("invalid TCP port")
		}
		result[port] = true
	}
	return result, nil
}

func skipReason(app model.Application, cfg config.Config, cutoff time.Time, clients map[int]bool) (string, error) {
	name := app.ProjectName + "/" + app.Name
	if !cfg.AppCleanup.Includes(name) {
		return "protected", nil
	}
	if app.State != "running" || app.PID <= 0 || app.Port <= 0 || app.ID == "" || strings.HasPrefix(app.ID, "-") {
		return "missing running server identity", nil
	}
	started, err := time.Parse(time.RFC3339, app.StartedAt)
	if err != nil {
		return "unknown start time", nil
	}
	if started.After(cutoff) {
		return "started recently", nil
	}
	for _, port := range append([]int{app.Port}, cfg.AppCleanup.ExtraPorts[name]...) {
		if clients[port] {
			return "connected client", nil
		}
		info, err := os.Stat(accessPath(cfg.DataDir, port))
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		if info.ModTime().After(cutoff) {
			return "recent gateway activity", nil
		}
	}
	return "", nil
}

type CleanupDecision struct {
	Name      string `json:"name"`
	Port      int    `json:"port"`
	WouldStop bool   `json:"wouldStop"`
	Reason    string `json:"reason"`
	original  model.Application
}

type CleanupPlan struct {
	Apps   []CleanupDecision
	cutoff time.Time
}

// PreviewCleanup is shared by the dashboard, the CLI preview and the actual job.
// Applications only includes persistent Portly servers, never temporary jobs.
func PreviewCleanup(ctx context.Context, client supervisor, cfg config.Config) (CleanupPlan, error) {
	if cfg.AppCleanup == nil {
		return CleanupPlan{}, errors.New("appCleanup is not configured")
	}
	idle, err := time.ParseDuration(cfg.AppCleanup.IdleFor)
	if err != nil || idle <= 0 {
		return CleanupPlan{}, errors.New("invalid cleanup duration")
	}
	plan := CleanupPlan{Apps: []CleanupDecision{}, cutoff: time.Now().Add(-idle)}
	apps, err := client.Applications(ctx)
	if err != nil {
		return CleanupPlan{}, err
	}
	clients, err := connectedPorts(ctx)
	if err != nil {
		return CleanupPlan{}, err
	}
	for _, app := range apps {
		if app.State != "running" {
			continue
		}
		reason, err := skipReason(app, cfg, plan.cutoff, clients)
		if err != nil {
			return CleanupPlan{}, err
		}
		plan.Apps = append(plan.Apps, CleanupDecision{
			Name: app.ProjectName + "/" + app.Name, Port: app.Port, original: app,
			WouldStop: reason == "", Reason: reason,
		})
	}
	return plan, nil
}

// Re-read the identity and connections before stopping one exact ID so a freshly restarted app stays up.
func Cleanup(ctx context.Context, client supervisor, cfg config.Config, apply bool, out io.Writer) error {
	plan, err := PreviewCleanup(ctx, client, cfg)
	if err != nil {
		return err
	}
	var failures []error
	var eligible, stopped int
	for _, decision := range plan.Apps {
		name, app := decision.Name, decision.original
		if !decision.WouldStop {
			fmt.Fprintf(out, "keep %s (%s)\n", name, decision.Reason)
			continue
		}
		eligible++
		if !apply {
			fmt.Fprintln(out, "would stop", name)
			continue
		}
		fresh, err := client.Applications(ctx)
		if err != nil {
			return err
		}
		connected, err := connectedPorts(ctx)
		if err != nil {
			return err
		}
		reason := "server changed"
		for _, current := range fresh {
			if current.ID == app.ID && current.PID == app.PID && current.StartedAt == app.StartedAt && current.Port == app.Port && current.ProjectName == app.ProjectName && current.Name == app.Name {
				reason, err = skipReason(current, cfg, plan.cutoff, connected)
				if err != nil {
					return err
				}
				break
			}
		}
		if reason != "" {
			fmt.Fprintf(out, "keep %s (%s)\n", name, reason)
			continue
		}
		if err := client.Stop(ctx, app.ID); err != nil {
			failures = append(failures, fmt.Errorf("%s: %w", name, err))
			continue
		}
		fmt.Fprintln(out, "stop requested", name)
		stopped++
	}
	fmt.Fprintf(out, "eligible=%d stop_requests=%d dry_run=%t\n", eligible, stopped, !apply)
	return errors.Join(failures...)
}
