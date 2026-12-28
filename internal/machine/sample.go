// Package machine samples host utilization independently of the managed process list.
package machine

import (
	"fmt"
	"os"
	"runtime"
	"strconv"
	"strings"
	"time"
)

type Sample struct {
	At          time.Time `json:"at"`
	CPU         *float64  `json:"cpu"`
	Steal       *float64  `json:"steal"`
	MemoryUsed  uint64    `json:"memoryUsed"`
	MemoryTotal uint64    `json:"memoryTotal"`
	DiskFree    uint64    `json:"diskFree"`
	DiskTotal   uint64    `json:"diskTotal"`
	Uptime      uint64    `json:"uptime"`
	Cores       int       `json:"cores"`
}

type Counters struct{ total, busy, steal uint64 }

func parseCPU(text string) (Counters, error) {
	fields := strings.Fields(strings.SplitN(text, "\n", 2)[0])
	if len(fields) < 9 || fields[0] != "cpu" {
		return Counters{}, fmt.Errorf("missing CPU counters")
	}
	var c Counters
	// guest times are already counted in user/nice. Idle, I/O wait and steal are not CPU work.
	for i, item := range fields[1:9] {
		n, err := strconv.ParseUint(item, 10, 64)
		if err != nil {
			return Counters{}, err
		}
		c.total += n
		switch i {
		case 3, 4:
		case 7:
			c.steal = n
		default:
			c.busy += n
		}
	}
	return c, nil
}

func (now Counters) utilization(prev Counters) (*float64, *float64) {
	if prev.total == 0 || now.total <= prev.total || now.busy < prev.busy || now.steal < prev.steal {
		return nil, nil
	}
	total := float64(now.total - prev.total)
	cpu, steal := 100*float64(now.busy-prev.busy)/total, 100*float64(now.steal-prev.steal)/total
	if cpu+steal > 100.001 {
		return nil, nil
	}
	return &cpu, &steal
}

func ReadCPU() Counters {
	data, _ := os.ReadFile("/proc/stat")
	counters, _ := parseCPU(string(data))
	return counters
}

func Read(prev Counters) (*Sample, Counters) {
	if runtime.GOOS != "linux" {
		return nil, Counters{}
	}
	now := ReadCPU()
	mem, err := os.ReadFile("/proc/meminfo")
	if err != nil || now.total == 0 {
		return nil, now
	}
	var total, available uint64
	var found bool
	for _, line := range strings.Split(string(mem), "\n") {
		if strings.HasPrefix(line, "MemTotal:") {
			fmt.Sscanf(line, "MemTotal: %d kB", &total)
		}
		if strings.HasPrefix(line, "MemAvailable:") {
			n, _ := fmt.Sscanf(line, "MemAvailable: %d kB", &available)
			found = n == 1
		}
	}
	if !found || total == 0 || available > total {
		return nil, now
	}
	up, _ := os.ReadFile("/proc/uptime")
	var seconds float64
	fmt.Sscan(string(up), &seconds)
	free, capacity := diskSpace()
	cpu, steal := now.utilization(prev)
	return &Sample{At: time.Now().UTC(), CPU: cpu, Steal: steal, MemoryUsed: (total - available) * 1024, MemoryTotal: total * 1024, DiskFree: free, DiskTotal: capacity, Uptime: uint64(seconds), Cores: runtime.NumCPU()}, now
}
