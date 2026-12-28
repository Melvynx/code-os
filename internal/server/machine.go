package server

import (
	"net/http"
	"runtime"

	"github.com/melvynx/code-os/internal/machine"
)

func (server HTTPServer) machineStatus(w http.ResponseWriter, _ *http.Request) {
	s := server.Service
	s.mutex.RLock()
	samples := make([]*machine.Sample, 0, len(s.resources))
	for _, r := range s.resources {
		if r.Machine != nil {
			samples = append(samples, r.Machine)
		}
	}
	available := len(s.resources) > 0 && s.resources[len(s.resources)-1].Machine != nil
	groups := s.cpuGroups
	s.mutex.RUnlock()
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"name": server.Config.EnvironmentName, "os": runtime.GOOS, "samples": samples, "available": available, "top": groups})
}
