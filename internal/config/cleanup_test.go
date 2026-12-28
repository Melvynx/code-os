package config

import "testing"

func TestCleanupConfig(t *testing.T) {
	cfg, err := Defaults()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.AppCleanup != nil {
		t.Fatal("cleanup must be opt-in")
	}
	cfg.AppCleanup = &AppCleanup{AtUTC: "20:00", IdleFor: "4h", Include: []string{"*/web", "*/pr[0-9]*"}}
	if err := cfg.Validate(); err != nil || !cfg.AppCleanup.Includes("feature/pr475") {
		t.Fatal("valid config rejected", err)
	}
	for _, invalid := range []AppCleanup{
		{AtUTC: "23:15\n[Service]", IdleFor: "4h", Include: []string{"*/web"}},
		{AtUTC: "20:00", IdleFor: "-1m", Include: []string{"*/web"}},
		{AtUTC: "20:00", IdleFor: "4h", Include: []string{"*/["}},
		{AtUTC: "20:00", IdleFor: "4h"},
		{AtUTC: "20:00", IdleFor: "4h", Include: []string{"*/web"}, ExtraPorts: map[string][]int{"feature/web": {99999}}},
	} {
		cfg.AppCleanup = &invalid
		if cfg.Validate() == nil {
			t.Errorf("accepted invalid config %+v", invalid)
		}
	}
}
