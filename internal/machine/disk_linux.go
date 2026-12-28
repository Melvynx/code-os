package machine

import "syscall"

func diskSpace() (uint64, uint64) {
	var fs syscall.Statfs_t
	if syscall.Statfs("/", &fs) != nil {
		return 0, 0
	}
	size := uint64(fs.Bsize)
	return fs.Bavail * size, (fs.Blocks - fs.Bfree + fs.Bavail) * size
}
