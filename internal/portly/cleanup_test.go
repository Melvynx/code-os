package portly

import (
	"bytes"
	"context"
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"

	"github.com/melvynx/code-os/internal/config"
	"github.com/melvynx/code-os/internal/model"
)

type cleanupFixture struct {
	apps    []model.Application
	listed  int
	change  func()
	stopped []string
}

func (f *cleanupFixture) Applications(context.Context) ([]model.Application, error) {
	f.listed++
	if f.listed == 2 && f.change != nil {
		f.change()
	}
	return append([]model.Application{}, f.apps...), nil
}
func (f *cleanupFixture) Stop(_ context.Context, id string) error {
	f.stopped = append(f.stopped, id)
	if id == "srv_fail" {
		return errors.New("refused")
	}
	return nil
}

func TestDailyCleanup(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("uses Linux ss")
	}
	base := model.Application{ID: "srv_dev", ProjectName: "test", Name: "web", PID: 19, Port: 1234, State: "running", StartedAt: time.Now().Add(-10 * time.Hour).Format(time.RFC3339)}
	for _, tc := range []struct {
		name   string
		edit   func(*model.Application)
		socket string
		want   string
	}{
		{"idle", nil, "", "stop requested"},
		{"protected", func(a *model.Application) { a.ProjectName = "keep" }, "", "protected"},
		{"unknown role", func(a *model.Application) { a.Name = "database" }, "", "protected"},
		{"new", func(a *model.Application) { a.StartedAt = time.Now().Format(time.RFC3339) }, "", "started recently"},
		{"unknown age", func(a *model.Application) { a.StartedAt = "" }, "", "unknown start time"},
		{"bad id", func(a *model.Application) { a.ID = "--all" }, "", "missing running"},
		{"connected", nil, "0 0 127.0.0.1:1234 127.0.0.1:43882", "connected client"},
		{"extra port", nil, "0 0 [::1]:9444 [::1]:44312", "connected client"},
		{"activity", nil, "", "recent gateway activity"},
		{"restart", nil, "", "server changed"},
		{"preview", nil, "", "would stop"},
		{"unreadable sockets", nil, "invalid", "error"},
		{"stop failed", func(a *model.Application) { a.ID = "srv_fail" }, "", "error"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			cfg := config.Config{DataDir: t.TempDir(), AppCleanup: &config.AppCleanup{
				Include: []string{"*/web"}, Exclude: []string{"keep/*"}, IdleFor: "4h", ExtraPorts: map[string][]int{"test/web": {9444}}}}
			bin := t.TempDir()
			if err := os.WriteFile(filepath.Join(bin, "ss"), []byte("#!/bin/sh\necho '"+tc.socket+"'\n"), 0700); err != nil {
				t.Fatal(err)
			}
			t.Setenv("PATH", bin)
			f := &cleanupFixture{apps: []model.Application{base}}
			if tc.edit != nil {
				tc.edit(&f.apps[0])
			}
			if tc.name == "restart" {
				f.change = func() { f.apps[0].PID++ }
			}
			if tc.name == "activity" {
				f.change = func() {
					if err := MarkAccess(cfg.DataDir, 1234); err != nil {
						t.Fatal(err)
					}
				}
			}
			var out bytes.Buffer
			err := Cleanup(context.Background(), f, cfg, tc.name != "preview", &out)
			if (err != nil) != (tc.want == "error") || (err == nil && !strings.Contains(out.String(), tc.want)) {
				t.Fatalf("log %q err %v", out.String(), err)
			}
			if tc.name == "idle" || tc.name == "stop failed" {
				if len(f.stopped) != 1 || f.stopped[0] != f.apps[0].ID {
					t.Fatalf("stopped %v", f.stopped)
				}
			} else if len(f.stopped) != 0 {
				t.Fatalf("unexpected stop %v", f.stopped)
			}
		})
	}
}

func TestCleanupExcludesPortlyTemporaryJobs(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("Linux CLI")
	}
	bin := filepath.Join(t.TempDir(), "portly")
	if err := os.WriteFile(bin, []byte(`#!/bin/sh
echo '{"projects":[{"name":"feature","servers":[{"name":"web","id":"srv_123","startedAt":"2026-01-01T00:00:00Z"}]}],"temporaryServers":[{"id":"tmp_123","name":"web","state":"running"}]}'
`), 0700); err != nil {
		t.Fatal(err)
	}
	apps, err := (Client{Binary: bin}).Applications(context.Background())
	if err != nil || len(apps) != 1 || apps[0].ID != "srv_123" || apps[0].StartedAt != "2026-01-01T00:00:00Z" {
		t.Fatalf("apps %+v err %v", apps, err)
	}
}
