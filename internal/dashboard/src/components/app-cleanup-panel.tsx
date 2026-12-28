import { CalendarClockIcon, ChevronDownIcon, CircleCheckIcon, ShieldCheckIcon } from "lucide-react"
import { useState } from "react"

import type { AppCleanup } from "@/api/client"
import type { useAppCleanup } from "@/api/queries"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Card } from "@/components/ui/card"
import { formatCount } from "@/lib/format"
import { cn } from "@/lib/utils"

const localTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZoneName: "shortOffset",
})

function RunTime({ value }: { value: string }) {
  return (
    <time dateTime={value} title={new Date(value).toUTCString()}>
      {localTime.format(new Date(value))}
    </time>
  )
}

function timerState(schedule: AppCleanup["schedule"]) {
  if (!schedule) return "Status unknown"
  if (!schedule.active) return "Inactive"
  if (!schedule.enabled) return "Not enabled at boot"
  if (!schedule.nextRun) return "No next run"
  return "Active"
}

function Decision({ app }: { app: AppCleanup["apps"][number] }) {
  if (app.wouldStop) return <Badge variant="warning">Would stop</Badge>
  if (app.reason === "protected") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheckIcon className="size-3.5" aria-hidden />
        Excluded from cleanup
      </span>
    )
  }
  return <span>Keep · {app.reason}</span>
}

export function CleanupSchedule({ data }: { data: AppCleanup }) {
  const [expanded, setExpanded] = useState(false)
  const { schedule, apps, idleFor } = data
  const state = timerState(schedule)
  const failed = schedule?.lastResult && schedule.lastResult !== "success"
  const excluded = apps.filter((app) => app.reason === "protected").length
  const eligible = apps.filter((app) => app.wouldStop).length

  return (
    <Card className="gap-0 py-0">
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <div className="grid grid-cols-1 items-center justify-between gap-x-6 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex items-center gap-3">
            <CalendarClockIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium">Daily cleanup</h2>
                <Badge variant={state === "Active" ? "success" : "warning"}>{state}</Badge>
                {failed ? <Badge variant="error">Last run failed</Badge> : null}
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {schedule?.active && schedule.nextRun ? (
                  <>
                    Next run <RunTime value={schedule.nextRun} />
                  </>
                ) : (
                  <>Configured for {data.atUTC} UTC</>
                )}
                <span className="mx-2">·</span>
                {idleFor} idle limit
              </p>
            </div>
          </div>
          <div className="flex grow flex-wrap items-center justify-between gap-3 sm:grow-0">
            <span className={cn("text-xs text-muted-foreground", eligible > 0 && "text-warning")}>
              {formatCount(eligible, "app")} eligible now
            </span>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline">
                {expanded ? "Hide preview" : "Preview cleanup"}
                <ChevronDownIcon
                  aria-hidden
                  data-icon="inline-end"
                  className={cn("transition-transform", expanded && "rotate-180")}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent forceMount hidden={!expanded} className="border-t px-4">
          <p className="pt-3 text-sm font-medium">
            {formatCount(eligible, "app")} would stop · {excluded} excluded from cleanup
          </p>
          <p className="pb-3 pt-1 text-sm leading-relaxed text-muted-foreground">
            Code OS checks again at the next run. It skips connected apps, temporary jobs and apps used in the last{" "}
            {idleFor}. Manual stops override these exclusions.
          </p>
          {apps.length ? (
            <ul aria-label="Cleanup preview" className="divide-y border-y">
              {apps
                .toSorted((a, b) => Number(b.wouldStop) - Number(a.wouldStop))
                .map((app) => (
                  <li
                    key={app.name}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 text-xs text-muted-foreground"
                  >
                    <span className="min-w-0 font-mono [overflow-wrap:anywhere]">
                      <span className="text-foreground">{app.name}</span>
                      {app.port > 0 ? <span className="ml-2">:{app.port}</span> : null}
                    </span>
                    <Decision app={app} />
                  </li>
                ))}
            </ul>
          ) : (
            <p className="border-y py-3 text-sm">No running apps.</p>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3 text-xs text-muted-foreground">
            {schedule?.lastRun ? (
              <>
                {schedule.lastResult === "success" ? (
                  <CircleCheckIcon className="size-3.5 text-success" aria-hidden />
                ) : null}
                <span>
                  Last run <RunTime value={schedule.lastRun} />
                </span>
                {schedule.lastResult ? (
                  <span className={cn(failed && "text-destructive")}>· {schedule.lastResult}</span>
                ) : null}
              </>
            ) : (
              <span>No run recorded</span>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

export function AppCleanupPanel({ query }: { query: ReturnType<typeof useAppCleanup> }) {
  if (query.isPending)
    return (
      <Card
        role="status"
        aria-label="Checking daily cleanup"
        className="grid grid-cols-1 items-center gap-x-6 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div className="flex h-11 items-center gap-3">
          <Skeleton className="size-5" />
          <div className="flex min-w-0 grow flex-col gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-full max-w-64" />
          </div>
        </div>
        <div className="flex h-8 max-sm:h-11 pointer-coarse:h-11 items-center justify-between gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-full w-36" />
        </div>
      </Card>
    )
  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm" role="alert">
        Daily cleanup preview unavailable
        <Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
          Retry
        </Button>
      </div>
    )
  }
  return query.data.configured ? <CleanupSchedule data={query.data} /> : null
}
