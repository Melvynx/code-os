package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCleanupUnits(t *testing.T) {
	dir := t.TempDir()
	if err := installCleanupUnits(dir, "/opt/code os/code-os", "/etc/my config.json", "20:00"); err != nil {
		t.Fatal(err)
	}
	for file, expected := range map[string][]string{
		"code-os-cleanup.service": {`ExecStart="/opt/code os/code-os" cleanup --config "/etc/my config.json" --apply`, "Type=oneshot"},
		cleanupTimer:              {"OnCalendar=*-*-* 20:00:00 UTC", "Persistent=true", "WantedBy=timers.target"},
	} {
		unit, err := os.ReadFile(filepath.Join(dir, file))
		if err != nil {
			t.Fatal(err)
		}
		for _, match := range expected {
			if !strings.Contains(string(unit), match) {
				t.Errorf("%s missing %s", file, match)
			}
		}
	}
}
