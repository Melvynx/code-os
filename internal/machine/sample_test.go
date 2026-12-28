package machine

import "testing"

func TestUtilization(t *testing.T) {
	before, _ := parseCPU("cpu 10 0 0 0 0 0 0 0 10 0")
	after, err := parseCPU("cpu 30 5 10 30 10 5 10 10 30 5\ncpu0 5")
	cpu, steal := after.utilization(before)
	if err != nil || cpu == nil || *cpu != 50 || *steal != 10 {
		t.Fatalf("cpu=%v steal=%v err=%v", cpu, steal, err)
	}
	for _, old := range []Counters{{}, after} {
		if c, _ := before.utilization(old); c != nil {
			t.Fatal("missing/reset baseline must not show zero")
		}
	}
	if _, err := parseCPU("cpu 0"); err == nil {
		t.Fatal("missing fields")
	}
}
