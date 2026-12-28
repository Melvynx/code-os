package config

import (
	"fmt"
	"path"
	"strings"
	"time"
)

// AppCleanup is opt-in. Rules match Portly project/server names, never commands or PIDs.
type AppCleanup struct {
	AtUTC      string           `json:"atUTC"`
	IdleFor    string           `json:"idleFor"`
	Include    []string         `json:"include"`
	Exclude    []string         `json:"exclude,omitempty"`
	ExtraPorts map[string][]int `json:"extraPorts,omitempty"`
}

func (c AppCleanup) validate() error {
	if t, err := time.Parse("15:04", c.AtUTC); err != nil || t.Format("15:04") != c.AtUTC {
		return fmt.Errorf("atUTC must be HH:MM")
	}
	if d, err := time.ParseDuration(c.IdleFor); err != nil || d <= 0 {
		return fmt.Errorf("idleFor must be a positive duration")
	}
	if len(c.Include) == 0 {
		return fmt.Errorf("include must list development servers")
	}
	for _, patterns := range [][]string{c.Include, c.Exclude} {
		for _, p := range patterns {
			if _, err := path.Match(p, ""); err != nil || strings.Count(p, "/") != 1 {
				return fmt.Errorf("invalid project/server pattern %q", p)
			}
		}
	}
	for name, ports := range c.ExtraPorts {
		for _, port := range ports {
			if port < 1 || port > 65535 {
				return fmt.Errorf("invalid extra port for %q", name)
			}
		}
	}
	return nil
}

func (c AppCleanup) Includes(name string) bool {
	for _, p := range c.Exclude {
		if ok, _ := path.Match(p, name); ok {
			return false
		}
	}
	for _, p := range c.Include {
		if ok, _ := path.Match(p, name); ok {
			return true
		}
	}
	return false
}
