import { useQuery } from "@tanstack/react-query"
import { z } from "zod"

import { ApiError } from "./client"

const sample = z.object({
  at: z.iso.datetime({ offset: true }),
  cpu: z.number().nullable(),
  steal: z.number().nullable(),
  cores: z.number(),
  uptime: z.number(),
  memoryUsed: z.number(),
  memoryTotal: z.number().positive(),
  diskFree: z.number(),
  diskTotal: z.number(),
})
const group = z.object({ name: z.string(), count: z.number(), share: z.number() })
const machine = z.object({
  top: z.array(group).nullish(),
  name: z.string(),
  os: z.string(),
  available: z.boolean(),
  samples: z.array(sample),
})
export type HostSample = z.infer<typeof sample>

export function useMachine() {
  return useQuery({
    queryKey: ["machine"],
    queryFn: async () => {
      const response = await fetch("/api/machine", { credentials: "same-origin" })
      if (!response.ok) throw new ApiError("Server metrics unavailable", response.status)
      return machine.parse(await response.json())
    },
    refetchInterval: 20_000,
    staleTime: 15_000,
  })
}
