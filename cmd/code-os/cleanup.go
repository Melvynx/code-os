package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"time"

	"github.com/melvynx/code-os/internal/config"
	"github.com/melvynx/code-os/internal/portly"
)

func cleanup(arguments []string) error {
	if runtime.GOOS != "linux" {
		return errors.New("app cleanup requires Linux and ss")
	}
	flags := flag.NewFlagSet("cleanup", flag.ContinueOnError)
	path := addConfigFlag(flags)
	apply := flags.Bool("apply", false, "stop eligible Portly development apps (default: preview)")
	if err := flags.Parse(arguments); err != nil {
		return err
	}
	if flags.NArg() != 0 {
		return errors.New("usage: code-os cleanup [--config path] [--apply]")
	}
	cfg, err := config.Load(*path)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	return portly.Cleanup(ctx, portly.Client{Binary: cfg.PortlyBinary}, cfg, *apply, os.Stdout)
}

const cleanupTimer = "code-os-cleanup.timer"

func installCleanupUnits(dir, executable, configPath, atUTC string) error {
	absolute, err := filepath.Abs(configPath)
	if err != nil {
		return err
	}
	unit := fmt.Sprintf(`[Unit]
Description=Stop idle Code OS development apps through Portly

[Service]
Type=oneshot
ExecStart=%s cleanup --config %s --apply
NoNewPrivileges=true
Nice=10
TimeoutStartSec=2min
`, strconv.Quote(executable), strconv.Quote(absolute))
	if err := os.WriteFile(filepath.Join(dir, "code-os-cleanup.service"), []byte(unit), 0600); err != nil {
		return err
	}
	timer := fmt.Sprintf(`[Unit]
Description=Daily Code OS app cleanup

[Timer]
OnCalendar=*-*-* %s:00 UTC
Persistent=true
AccuracySec=1min

[Install]
WantedBy=timers.target
`, atUTC)
	return os.WriteFile(filepath.Join(dir, cleanupTimer), []byte(timer), 0600)
}
