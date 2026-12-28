package server

import (
	"context"
	"net/http"
	"os"
	"os/exec"
	"strings"
	"time"

	"github.com/melvynx/code-os/internal/portly"
	"github.com/melvynx/code-os/internal/systemd"
)

type cleanupSchedule struct {
	Active     bool       `json:"active"`
	Enabled    bool       `json:"enabled"`
	NextRun    *time.Time `json:"nextRun,omitempty"`
	LastRun    *time.Time `json:"lastRun,omitempty"`
	LastResult string     `json:"lastResult,omitempty"`
}

// Read the installed user units. The config alone cannot tell us if the timer is running.
func readCleanupSchedule(ctx context.Context) *cleanupSchedule {
	cmd := exec.CommandContext(ctx, "systemctl", "--user", "show", "code-os-cleanup.timer", "code-os-cleanup.service",
		"--property=Id,ActiveState,UnitFileState,NextElapseUSecRealtime,ExecMainExitTimestamp,Result")
	cmd.Env = append(os.Environ(), "LC_ALL=C", "TZ=UTC")
	output, err := cmd.Output()
	if err != nil {
		return nil
	}
	var schedule *cleanupSchedule
	var last *time.Time
	var result string
	for _, unit := range strings.Split(string(output), "\n\n") {
		props := systemd.Properties(unit)
		switch props["Id"] {
		case "code-os-cleanup.timer":
			schedule = &cleanupSchedule{
				Active:  props["ActiveState"] == "active",
				Enabled: props["UnitFileState"] == "enabled",
				NextRun: systemd.Timestamp(props["NextElapseUSecRealtime"]),
			}
		case "code-os-cleanup.service":
			last, result = systemd.Timestamp(props["ExecMainExitTimestamp"]), props["Result"]
		}
	}
	if schedule != nil && last != nil {
		schedule.LastRun, schedule.LastResult = last, result
	}
	return schedule
}

func (server HTTPServer) appCleanup(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	cfg := server.Config.AppCleanup
	if cfg == nil {
		writeJSON(w, http.StatusOK, map[string]bool{"configured": false})
		return
	}
	ctx, cancel := contextWithTimeout(r, 5*time.Second)
	defer cancel()
	plan, err := portly.PreviewCleanup(ctx, server.Service.Portly, server.Config)
	if err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "Could not check running apps and connections."})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"configured": true, "atUTC": cfg.AtUTC, "idleFor": cfg.IdleFor,
		"schedule": readCleanupSchedule(ctx), "apps": plan.Apps,
	})
}
