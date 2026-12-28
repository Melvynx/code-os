import { useMutationState, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  fetchAppCleanup,
  fetchSnapshot,
  refreshSnapshot,
  stopAllApplications,
  stopApplication,
  terminateAgent,
} from "./client"
import { fetchResourceHistory } from "./resources"

const REFRESH_INTERVAL = 30_000
const SNAPSHOT_STALE_TIME = 15_000

export const snapshotKeys = {
  all: ["snapshot"] as const,
  resources: ["resources"] as const,
  cleanup: ["app-cleanup"] as const,
}

export function useSnapshot() {
  return useQuery({
    queryKey: snapshotKeys.all,
    queryFn: fetchSnapshot,
    refetchInterval: REFRESH_INTERVAL,
    staleTime: SNAPSHOT_STALE_TIME,
    retry: 1,
  })
}

export function useAppCleanup() {
  return useQuery({
    queryKey: snapshotKeys.cleanup,
    queryFn: fetchAppCleanup,
    refetchInterval: REFRESH_INTERVAL,
    staleTime: SNAPSHOT_STALE_TIME,
    retry: 1,
  })
}

export function useResourceHistory() {
  return useQuery({
    queryKey: snapshotKeys.resources,
    queryFn: fetchResourceHistory,
    refetchInterval: REFRESH_INTERVAL,
    staleTime: SNAPSHOT_STALE_TIME,
    retry: 1,
  })
}

export function useRefreshSnapshot() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: refreshSnapshot,
    onSuccess: (snapshot) => {
      void queryClient.invalidateQueries({ queryKey: ["machine"] })
      void queryClient.invalidateQueries({ queryKey: ["status"] })
      queryClient.setQueryData(snapshotKeys.all, snapshot)
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.cleanup })
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.resources })
    },
  })
}

const stopKeys = {
  app: ["stop", "app"],
  all: ["stop", "all"],
  agent: ["stop", "agent"],
} as const

export function usePendingStops() {
  const pending = useMutationState({
    filters: { mutationKey: ["stop"], status: "pending" },
    select: (mutation) => ({ kind: mutation.options.mutationKey?.[1], id: mutation.state.variables }),
  })
  const all = pending.some((item) => item.kind === "all")
  return {
    all,
    anyApp: pending.some((item) => item.kind === "app"),
    app: (id: string) => all || pending.some((item) => item.kind === "app" && item.id === id),
    agent: (id: string) => pending.some((item) => item.kind === "agent" && item.id === id),
  }
}

export function useStopApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: stopKeys.app,
    mutationFn: stopApplication,
    onSuccess: (snapshot) => {
      queryClient.setQueryData(snapshotKeys.all, snapshot)
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.cleanup })
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.resources })
    },
  })
}

export function useStopAllApplications() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: stopKeys.all,
    mutationFn: stopAllApplications,
    onSuccess: (snapshot) => {
      queryClient.setQueryData(snapshotKeys.all, snapshot)
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.cleanup })
      void queryClient.invalidateQueries({ queryKey: snapshotKeys.resources })
    },
  })
}

export function useTerminateAgent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: stopKeys.agent,
    mutationFn: terminateAgent,
    onSuccess: async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 500))
      await queryClient.invalidateQueries({ queryKey: snapshotKeys.all })
      await queryClient.invalidateQueries({ queryKey: snapshotKeys.resources })
    },
  })
}
