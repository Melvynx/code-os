import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { AppCleanup } from "@/api/client"
import { CleanupSchedule } from "./app-cleanup-panel"

const cleanup: AppCleanup = {
  configured: true,
  atUTC: "20:00",
  idleFor: "4h",
  schedule: { enabled: true, active: true, nextRun: "2026-12-21T20:00:00Z" },
  apps: [
    { name: "media/studio", port: 4500, wouldStop: false, reason: "protected" },
    { name: "demo/web", port: 3000, wouldStop: true, reason: "" },
    { name: "test/dev", port: 4501, wouldStop: false, reason: "connected client" },
  ],
}

describe("Daily cleanup", () => {
  it("shows the live schedule and expands a read-only preview with eligible apps first", () => {
    render(<CleanupSchedule data={cleanup} />)
    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByText("1 app eligible now")).toBeInTheDocument()
    expect(screen.getByText("demo/web")).not.toBeVisible()
    const preview = screen.getByRole("button", { name: "Preview cleanup" })
    fireEvent.click(preview)
    expect(preview).toHaveAttribute("aria-expanded", "true")
    const rows = within(screen.getByRole("list", { name: "Cleanup preview" })).getAllByRole("listitem")
    expect(rows[0]).toHaveTextContent("demo/web")
    expect(rows[0]).toHaveTextContent("Would stop")
    expect(rows[1]).toHaveTextContent("Excluded from cleanup")
    expect(rows[2]).toHaveTextContent("Keep · connected client")
    expect(screen.getAllByRole("button")).toHaveLength(1)
    fireEvent.click(preview)
    expect(screen.getByText("demo/web")).not.toBeVisible()
  })

  it("distinguishes an unknown timer, an inactive timer and a failed run", () => {
    const { rerender } = render(<CleanupSchedule data={{ ...cleanup, apps: [], schedule: null }} />)
    expect(screen.getByText("Status unknown")).toBeVisible()
    expect(screen.getByText("0 apps eligible now")).toBeVisible()
    rerender(
      <CleanupSchedule
        data={{
          ...cleanup,
          schedule: {
            active: false,
            enabled: true,
            lastRun: "2026-12-20T20:00:00Z",
            lastResult: "exit-code",
          },
        }}
      />,
    )
    expect(screen.getByText("Inactive")).toBeVisible()
    expect(screen.getByText("Last run failed")).toBeVisible()
    expect(screen.queryByText(/Next run/)).not.toBeInTheDocument()
  })
})
