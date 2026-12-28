import { describe, expect, it } from "vitest"

import type { HostSample } from "@/api/machine"
import { hostPoints, saturated } from "./host-history"

const sample = (minute: number): HostSample => ({
  at: new Date(Date.UTC(2026, 0, 1, 12, minute)).toISOString(),
  cores: 8,
  cpu: 75,
  steal: 2,
  uptime: 42,
  diskFree: 0,
  diskTotal: 100,
  memoryUsed: 10,
  memoryTotal: 40,
})

describe("host history", () => {
  it("selects the requested window and uses the measured memory share", () => {
    const data = hostPoints([sample(0), sample(17), sample(18)], 15)
    expect(data).toHaveLength(2)
    expect(data[1]).toMatchObject({ cpu: 75, memory: 25, steal: 2 })
  })

  it("keeps unknown CPU readings and missing intervals blank", () => {
    expect(hostPoints([], 60)).toEqual([])
    const data = hostPoints([{ ...sample(0), cpu: null }, sample(5)], 15)
    expect(data[0]?.cpu).toBeNull()
    expect(data[1]).toMatchObject({ cpu: null, memory: null, steal: null })
    expect(data[2]?.cpu).toBe(75)
  })
})

it("requires continuous pressure, including steal, for at least two minutes", () => {
  const busy = (minute: number) => ({ ...sample(minute), cpu: 74, steal: 22 })
  expect(saturated([busy(0), busy(1), busy(2)])).toBe(true)
  expect(saturated([busy(0), sample(1), busy(2)])).toBe(false)
  expect(saturated([busy(0), busy(2)])).toBe(false)
  expect(saturated([busy(0), busy(1)])).toBe(false)
})
