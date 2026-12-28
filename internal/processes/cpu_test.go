package processes

import (
	"testing"
	"time"
)

func TestCPUPercentUsesProcessTreeLifetime(t *testing.T) {
	t.Parallel()
	now := time.Date(2026, 9, 9, 2, 0, 0, 0, time.UTC)
	// 100 ticks = 1s CPU over 10s of life (startTime 1000 ticks, uptime 20s)
	if got := cpuPercent(100, 1_000, CPUMark{}, now, 20); got != 10 {
		t.Fatalf("lifetime cpu = %v, want 10", got)
	}
	if got := cpuPercent(13635, 0, CPUMark{}, now, 598); got < 20 || got > 25 {
		t.Fatalf("lumail-scale tree cpu = %v, want ~22.8", got)
	}
}

func TestTopSinceGroupsByNameAndSkipsReusedPIDs(t *testing.T) {
	before := CPUFrame{10, map[int]usageMark{1: {"chrome", 2, 1}, 2: {"chrome", 5, 5}, 3: {"node", 6, 3}, 4: {"node", 1, 1}}}
	after := CPUFrame{20, map[int]usageMark{1: {"chrome", 2, 501}, 2: {"chrome", 5, 1005}, 3: {"node", 7, 7500}, 4: {"node", 1, 201}}}
	got := after.TopSince(before, 2)
	if len(got) != 2 || got[0] != (CPUGroup{"chrome", 2, 75}) || got[1].Share != 10 {
		t.Fatalf("top = %+v", got)
	}
	if len(after.TopSince(CPUFrame{}, 2)) != 0 || len(before.TopSince(after, 2)) != 0 {
		t.Fatal("missing or stale baseline must not produce rankings")
	}
}
