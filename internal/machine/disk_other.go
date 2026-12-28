//go:build !linux

package machine

func diskSpace() (uint64, uint64) { return 0, 0 }
