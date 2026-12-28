package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/melvynx/code-os/internal/config"
	"github.com/melvynx/code-os/internal/portly"
)

const cleanupURL = "/api/applications/cleanup"

func TestCleanupPreviewAccess(t *testing.T) {
	fixture := newAuthFixture(t)
	for _, path := range []string{cleanupURL, cleanupURL + "?bp=" + fixture.bypassKey} {
		w := httptest.NewRecorder()
		fixture.handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("cleanup preview accessible with no login: %d", w.Code)
		}
	}
	req := httptest.NewRequest(http.MethodGet, cleanupURL, nil)
	req.AddCookie(loginFixture(t, fixture))
	w := httptest.NewRecorder()
	fixture.handler.ServeHTTP(w, req)
	if w.Code != http.StatusOK || strings.TrimSpace(w.Body.String()) != `{"configured":false}` {
		t.Fatalf("unexpected unconfigured response %d %s", w.Code, w.Body.String())
	}
}

func TestCleanupPreviewReadOnly(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("Linux systemd user units")
	}
	dir := t.TempDir()
	t.Setenv("PATH", dir)
	tool := func(name, body string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(dir, name), []byte("#!/bin/sh\n"+body+"\n"), 0700); err != nil {
			t.Fatal(err)
		}
	}
	tool("portly", `[ "$1" = status ] || exit 1
echo '{"projects":[{"name":"p","servers":[{"id":"srv_x","name":"web","state":"running","port":3030,"pid":9,"startedAt":"2020-01-01T01:00:00Z","command":"never-expose-me"},{"id":"srv_2","name":"store","state":"running","port":3306,"pid":8}]}],"temporaryServers":[{"name":"test","state":"running"}]}'`)
	tool("ss", "exit 0")
	tool("systemctl", `echo 'NextElapseUSecRealtime=Mon 2026-12-21 20:00:00 UTC
Id=code-os-cleanup.timer
ActiveState=active
UnitFileState=enabled

Result=success
ExecMainExitTimestamp=Mon 2026-12-21 08:47:31 UTC
Id=code-os-cleanup.service
ActiveState=inactive'`)
	s := HTTPServer{Config: config.Config{DataDir: dir, AppCleanup: &config.AppCleanup{AtUTC: "20:00", IdleFor: "4h", Include: []string{"*/web"}}},
		Service: &Service{Portly: portly.Client{Binary: "portly"}}}
	get := func() *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		s.appCleanup(w, httptest.NewRequest(http.MethodGet, cleanupURL, nil))
		return w
	}
	w := get()
	var result struct {
		Schedule *cleanupSchedule
		Apps     []portly.CleanupDecision
	}
	if w.Code != http.StatusOK || json.Unmarshal(w.Body.Bytes(), &result) != nil || strings.Contains(w.Body.String(), "never-expose-me") {
		t.Fatalf("preview %d %s", w.Code, w.Body.String())
	}
	timer := result.Schedule
	if timer == nil || !timer.Active || !timer.Enabled || timer.NextRun == nil || timer.NextRun.Hour() != 20 || timer.LastRun == nil || timer.LastResult != "success" {
		t.Fatalf("schedule %+v", timer)
	}
	if len(result.Apps) != 2 || !result.Apps[0].WouldStop || result.Apps[1].WouldStop || result.Apps[1].Reason != "protected" {
		t.Fatalf("apps %+v", result.Apps)
	}
	tool("systemctl", "exit 1")
	if w := get(); w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"schedule":null`) {
		t.Fatalf("missing timer: %d %s", w.Code, w.Body.String())
	}
	tool("ss", "exit 1")
	if w := get(); w.Code != http.StatusServiceUnavailable {
		t.Fatalf("missing socket data: %d", w.Code)
	}
}
