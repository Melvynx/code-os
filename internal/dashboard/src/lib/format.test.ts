import { describe, expect, it } from "vitest"

import {
  formatBytes,
  formatFreeSpace,
  formatChangeCount,
  formatCount,
  formatRelativeTime,
  getChangeCount,
  matchesQuery,
} from "./format"

describe("dashboard formatters", () => {
  it("pluralizes counts", () => {
    expect(formatChangeCount(1)).toBe("1 change")
    expect(formatChangeCount(15)).toBe("15 changes")
    expect(formatCount(1, "worktree")).toBe("1 worktree")
    expect(formatCount(0, "subproject")).toBe("0 subprojects")
  })

  it("formats bytes with an appropriate unit", () => {
    expect(formatFreeSpace(0)).toBe("0 B")
    expect(formatFreeSpace(1_073_741_824)).toBe("1.0 GiB")
    expect(formatBytes(0)).toBe("—")
    expect(formatBytes(1_024)).toBe("1 KiB")
    expect(formatBytes(1_610_612_736)).toBe("1.5 GiB")
  })

  it("formats elapsed time", () => {
    const currentTime = Date.parse("2026-08-28T12:00:00Z")
    expect(formatRelativeTime("2026-08-28T11:58:00Z", currentTime)).toBe("2m ago")
    expect(formatRelativeTime("2026-08-28T12:02:00Z", currentTime)).toBe("in 2m")
  })

  it("counts every visible Git change", () => {
    expect(
      getChangeCount({
        id: "project",
        name: "Code OS",
        path: "/root/projects/code-os",
        worktrees: [],
        subprojects: [],
        git: {
          branch: "main",
          ahead: 0,
          behind: 0,
          modified: 2,
          added: 1,
          deleted: 1,
          untracked: 3,
          conflicts: 0,
        },
      }),
    ).toBe(7)
  })

  it("matches values without regard to case", () => {
    expect(matchesQuery("code", ["Code OS", 7890])).toBe(true)
    expect(matchesQuery("code os", ["Code OS", 7890])).toBe(true)
    expect(matchesQuery("portly", ["Code OS", 7890])).toBe(false)
  })
})
