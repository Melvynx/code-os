package processes

import "sort"

// CPUFrame reuses the agent scan. Only executable names and numeric counters
// survive the scan, never command-line arguments or environment variables.
type CPUFrame struct {
	uptime float64
	marks  map[int]usageMark
}

type usageMark struct {
	name         string
	start, ticks uint64
}

type CPUGroup struct {
	Name  string  `json:"name"`
	Count int     `json:"count"`
	Share float64 `json:"share"`
}

// TopSince estimates shares of the whole host for processes present in both
// snapshots. Short-lived processes can exit before the next sample.
func (f CPUFrame) TopSince(prev CPUFrame, cores int) []CPUGroup {
	seconds := f.uptime - prev.uptime
	if prev.uptime == 0 || seconds < 1 || seconds > 90 || cores < 1 {
		return nil
	}
	groups := make(map[string]CPUGroup)
	for pid, m := range f.marks {
		old, ok := prev.marks[pid]
		if !ok || old.start != m.start || old.name != m.name || old.ticks >= m.ticks {
			continue
		}
		group := groups[m.name]
		group.Name = m.name
		group.Count++
		group.Share += 100 * float64(m.ticks-old.ticks) / (seconds * clockTicksPerSecond * float64(cores))
		groups[m.name] = group
	}
	out := make([]CPUGroup, 0, len(groups))
	for _, g := range groups {
		if g.Share >= 0.05 {
			out = append(out, g)
		}
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Share == out[j].Share {
			return out[i].Name < out[j].Name
		}
		return out[i].Share > out[j].Share
	})
	return out[:min(5, len(out))]
}
