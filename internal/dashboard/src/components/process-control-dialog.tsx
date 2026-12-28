import { useRef } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type ProcessControlDialogProps = Readonly<{
  action: "application" | "agent" | "all"
  name: string
  pending: boolean
  disabled?: boolean
  size?: "sm" | "default"
  onConfirm: () => Promise<unknown>
}>

const COPY = {
  application:
    "This stops the app and its child processes, even if excluded from cleanup. You can restart it in Portly.",
  agent: "This sends SIGTERM to the agent and may interrupt its current task.",
  all: "Portly will stop every running application, including those excluded from cleanup. Agents stay running.",
} as const

export function ProcessControlDialog({
  action,
  name,
  pending,
  disabled = false,
  size = "sm",
  onConfirm,
}: ProcessControlDialogProps) {
  const inFlight = useRef(false)
  const label = action === "all" ? `Stop all ${name}` : "Stop"
  async function confirm() {
    if (pending || disabled || inFlight.current) return
    inFlight.current = true
    const id = toast.loading(`Stopping ${name}…`)
    try {
      await onConfirm()
      toast.success(`Stop request accepted for ${name}`, { id })
    } catch (err) {
      toast.error(`Could not confirm stop for ${name}`, {
        id,
        description:
          err instanceof Error && err.name !== "TimeoutError"
            ? err.message
            : "Refresh to check the process before trying again.",
      })
    } finally {
      inFlight.current = false
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size={size}
          aria-label={pending ? `Stopping ${name}` : action === "all" ? label : `Stop ${name}`}
          variant={action === "all" ? "destructive" : "outline"}
          aria-busy={pending}
          disabled={disabled || pending}
        >
          <span className="inline-grid place-items-center">
            <span className={pending ? "invisible col-start-1 row-start-1" : undefined}>{label}</span>
            {pending && <Spinner aria-hidden className="col-start-1 row-start-1" />}
          </span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="[overflow-wrap:anywhere]">Stop {name}?</AlertDialogTitle>
          <AlertDialogDescription>{COPY[action]}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={disabled || pending} onClick={() => void confirm()}>
            Confirm stop
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
