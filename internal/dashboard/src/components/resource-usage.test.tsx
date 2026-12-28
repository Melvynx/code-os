import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ResourceUsage } from "./resource-usage"

describe("ResourceUsage", () => {
  it("graphs grouped apps and agents and exposes guarded stop controls", () => {
    render(
      <ResourceUsage
        capacity={{ cores: 8, memoryTotal: 8_000_000_000 }}
        applications={[
          {
            id: "srv_demo",
            projectId: "project-demo",
            projectName: "Demo",
            name: "web",
            command: "pnpm dev",
            state: "running",
            port: 3000,
            pid: 120,
            healthy: true,
            cpuPercent: 12.5,
            memoryBytes: 256_000_000,
            residentMemoryBytes: 240_000_000,
            restartCount: 0,
          },
        ]}
        agents={[
          {
            id: "42:9001",
            name: "Codex agent",
            command: "codex",
            pid: 42,
            cpuPercent: 28,
            memoryBytes: 800_000_000,
            processCount: 4,
          },
        ]}
        onStopApplication={vi.fn()}
        onTerminateAgent={vi.fn()}
      />,
    )

    expect(screen.getByText("Codex agent")).toBeInTheDocument()
    expect(screen.getByText("Demo")).toBeInTheDocument()
    expect(screen.getByText("Web · PID 120")).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "CPU: 28.0%" })).toBeInTheDocument()
    const stopButtons = screen.getAllByRole("button", { name: /^Stop / })
    expect(stopButtons).toHaveLength(2)

    expect(stopButtons[0]).toHaveAccessibleName(/Stop Codex agent · PID 42/)
    fireEvent.click(stopButtons[1]!)
    expect(screen.getByRole("alertdialog", { name: "Stop Demo Web?" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Confirm stop" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })
})
