import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ProcessControlDialog } from "./process-control-dialog"

describe("ProcessControlDialog", () => {
  it("guards a machine-wide stop behind confirmation", () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(
      <ProcessControlDialog
        action="all"
        name="9 running applications"
        pending={false}
        size="default"
        onConfirm={onConfirm}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "Stop all 9 running applications" }))
    expect(screen.getByRole("alertdialog", { name: "Stop 9 running applications?" })).toBeInTheDocument()
    expect(screen.getByText(/every running application/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Confirm stop" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("closes immediately after confirmation and prevents another stop during the request", () => {
    const onConfirm = vi.fn(() => new Promise<void>(() => {}))
    const dialog = (pending: boolean) => (
      <ProcessControlDialog action="application" name="Example" pending={pending} onConfirm={onConfirm} />
    )
    const { rerender } = render(dialog(false))
    fireEvent.click(screen.getByRole("button", { name: "Stop Example" }))
    fireEvent.click(screen.getByRole("button", { name: "Confirm stop" }))
    expect(screen.queryByRole("alertdialog")).toBeNull()
    rerender(dialog(true))
    const button = screen.getByRole("button", { name: "Stopping Example" })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("aria-busy", "true")
    fireEvent.click(button)
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("dismisses a stop without contacting the server", () => {
    const onConfirm = vi.fn()
    render(<ProcessControlDialog action="agent" name="Editor" pending={false} onConfirm={onConfirm} />)
    fireEvent.click(screen.getByRole("button", { name: "Stop Editor" }))
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("disables the stop-all trigger when nothing is running", () => {
    render(
      <ProcessControlDialog action="all" name="0 running applications" pending={false} disabled onConfirm={vi.fn()} />,
    )

    expect(screen.getByRole("button", { name: "Stop all 0 running applications" })).toBeDisabled()
  })
})
