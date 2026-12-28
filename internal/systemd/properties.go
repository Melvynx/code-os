// Package systemd reads user unit properties returned by systemctl show.
package systemd

import (
	"strings"
	"time"
)

func Properties(output string) map[string]string {
	properties := map[string]string{}
	for _, line := range strings.Split(output, "\n") {
		key, value, ok := strings.Cut(line, "=")
		if ok {
			properties[key] = value
		}
	}
	return properties
}

func Timestamp(value string) *time.Time {
	value = strings.TrimSpace(value)
	if value == "" || value == "n/a" || value == "0" {
		return nil
	}
	for _, layout := range []string{"Mon 2006-01-02 15:04:05 MST", time.RFC3339} {
		if parsed, err := time.Parse(layout, value); err == nil {
			return &parsed
		}
		if parsed, err := time.ParseInLocation(layout, value, time.Local); err == nil {
			return &parsed
		}
	}
	return nil
}
