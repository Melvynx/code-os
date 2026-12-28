import { Link } from "@tanstack/react-router"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ArrowUpRightIcon,
  AppWindowIcon,
  CpuIcon,
  HardDriveIcon,
  MemoryStickIcon,
  ServerIcon,
} from "lucide-react"

import { HostHistory, saturated } from "@/components/host-history"
import type { Application } from "@/api/schema"
import { ApplicationStatusBadge } from "@/components/status-badge"
import { useMachine } from "@/api/machine"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Skeleton } from "@/components/ui/skeleton"
import { formatBytes, formatFreeSpace, formatCount, formatRelativeTime } from "@/lib/format"

function uptime(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${Math.floor(seconds / 60) % 60}m`
}

export function ServerOverview({
  running,
  total,
  incidents,
}: {
  running: number
  total: number
  incidents: Application[]
}) {
  const host = useMachine()
  const data = host.data
  const point = data?.available ? data.samples.at(-1) : undefined
  const stale = point && Date.now() - Date.parse(point.at) > 90_000
  const disk = point?.diskTotal ? (1 - point.diskFree / point.diskTotal) * 100 : null
  const warning = disk != null && disk >= 90
  const cpuAlert = !!(point && !stale && !host.isError && data && saturated(data.samples))
  const top = data?.top?.[0]
  const stats: { title: string; icon: typeof CpuIcon; value: number | null; info: string; warning?: boolean }[] = point
    ? [
        {
          title: "CPU usage",
          icon: CpuIcon,
          warning: cpuAlert,
          value: point.cpu,
          info: `${point.cores} vCPUs` + (point.steal == null ? "" : ` · ${point.steal.toFixed(1)}% steal`),
        },
        {
          title: "Memory",
          icon: MemoryStickIcon,
          value: (point.memoryUsed / point.memoryTotal) * 100,
          info: `${formatBytes(point.memoryUsed)} of ${formatBytes(point.memoryTotal)}`,
        },
        {
          title: "Disk usage",
          icon: HardDriveIcon,
          value: disk,
          info:
            disk == null
              ? "Capacity unavailable"
              : `${formatFreeSpace(point.diskFree)} free of ${formatBytes(point.diskTotal)}`,
          warning,
        },
      ]
    : []
  stats.push({ title: "Applications", icon: AppWindowIcon, value: null, info: `${total} configured` })
  return (
    <section aria-labelledby="server-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 id="server-heading" className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">
              {data?.name || "Server overview"}
            </h1>
            {point && (
              <Badge variant={stale || host.isError ? "warning" : "success"}>
                {stale || host.isError ? "Out of date" : "Online"}
              </Badge>
            )}
          </div>
          {point && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <ServerIcon aria-hidden className="size-4" />
              Linux · Up {uptime(point.uptime)} · Updated {formatRelativeTime(point.at)}
            </p>
          )}
        </div>
        <Button asChild variant="outline">
          <Link to="/status">Server status</Link>
        </Button>
      </div>
      {host.isPending && <Skeleton role="status" aria-label="Loading server metrics" className="h-32" />}
      {(host.isError || (!host.isPending && !point && data?.os === "linux")) && (
        <Alert>
          <AlertTitle>Server metrics unavailable</AlertTitle>
          <AlertDescription>
            <Button variant="outline" onClick={() => void host.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ title, icon: Icon, value, info, warning }) => (
          <Card key={title}>
            <CardContent className="flex flex-col gap-3 max-sm:px-3">
              <div className="flex flex-wrap items-center justify-between gap-1 text-sm text-muted-foreground">
                {title}
                {title === "CPU usage" && cpuAlert ? (
                  <Badge variant="warning">High</Badge>
                ) : (
                  <Icon className="size-4 shrink-0" aria-hidden />
                )}
              </div>
              <p className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
                {title === "Applications" ? (
                  <>
                    {running} <span className="text-sm font-normal tracking-normal text-muted-foreground">running</span>
                  </>
                ) : value === null ? (
                  "—"
                ) : (
                  `${value.toFixed(1)}%`
                )}
              </p>
              {title === "Applications" && <span className="h-1" />}
              {value !== null && (
                <Progress
                  aria-label={title}
                  value={value}
                  className={
                    warning
                      ? "[&>[data-slot=progress-indicator]]:bg-warning"
                      : title === "Memory"
                        ? "[&>[data-slot=progress-indicator]]:bg-memory"
                        : "[&>[data-slot=progress-indicator]]:bg-info"
                  }
                />
              )}
              <p className="text-xs tabular-nums text-muted-foreground">
                {info}
                {title === "Applications" && incidents.length > 0 && (
                  <span className="text-warning"> · {formatCount(incidents.length, "alert")}</span>
                )}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)]">
        {point && data && <HostHistory samples={data.samples} />}
        <Card
          className={cpuAlert || warning || incidents.length ? "min-w-0 gap-3 max-xl:order-first" : "min-w-0 gap-3"}
        >
          <CardHeader className="flex items-center justify-between">
            <CardTitle asChild>
              <h2>Needs attention</h2>
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              {incidents.length + Number(warning) + Number(cpuAlert)}
            </span>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            {cpuAlert && point && (
              <a
                href="#cpu-groups"
                className="flex min-h-12 items-center justify-between gap-2 border-b py-3 hover:bg-muted"
              >
                <span className="min-w-0 grow">
                  CPU pressure
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {point.cpu?.toFixed(1)}% busy · {point.steal?.toFixed(1)}% steal
                  </span>
                  <span className="block text-xs text-muted-foreground">At least 95% combined for 2 min</span>
                  {top && (
                    <span className="mt-2 block text-xs tabular-nums [overflow-wrap:anywhere]">
                      Top group · {top.name}
                      {top.count > 1 && " × " + top.count} · {top.share.toFixed(1)}% of VPS
                    </span>
                  )}
                </span>
                <Badge variant="warning">High</Badge>
                <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </a>
            )}
            {warning && point && (
              <Collapsible className="border-b last:border-0">
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    className="group h-auto min-h-12 w-full justify-between gap-2 px-0 text-left font-normal whitespace-normal"
                  >
                    <span className="min-w-0">
                      Root disk <span className="text-muted-foreground">· {formatFreeSpace(point.diskFree)} free</span>
                    </span>
                    <Badge className="ms-auto" variant="warning">
                      Low space
                    </Badge>
                    <ChevronDownIcon
                      aria-hidden
                      className="text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
                    />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pb-3 text-sm text-muted-foreground">
                  <p>
                    {formatBytes(point.diskTotal - point.diskFree)} used of {formatBytes(point.diskTotal)} on{" "}
                    <code>/</code>.
                  </p>
                  <p className="mt-1">
                    Free at least {(Math.floor(((point.diskTotal * 0.1 - point.diskFree) / 2 ** 30) * 10) + 1) / 10} GiB
                    to get below 90% usage.
                  </p>
                </CollapsibleContent>
              </Collapsible>
            )}
            {incidents.slice(0, 3).map((app) => (
              <Link
                key={app.id}
                to="/applications"
                search={{ view: "issues", app: app.id }}
                className="group flex min-h-12 items-center justify-between gap-2 border-b py-3 last:border-0 hover:bg-muted"
              >
                <span className="min-w-0 grow [overflow-wrap:anywhere]">
                  {app.projectName} <span className="text-muted-foreground">/ {app.name}</span>
                </span>
                <ApplicationStatusBadge application={app} />
                <ChevronRightIcon
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                />
              </Link>
            ))}
            {!cpuAlert && !warning && !incidents.length && (
              <p className="text-muted-foreground">
                {point && !stale && !host.isError ? "No current alerts." : "No app alerts. Server data unavailable."}
              </p>
            )}
            {incidents.length > 0 && (
              <Button asChild className="mt-auto" variant="ghost">
                <Link to="/applications" search={{ view: "issues" }}>
                  Review {formatCount(incidents.length, "app")}
                  <ArrowUpRightIcon data-icon="inline-end" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

export function TopCPU() {
  const machine = useMachine()
  const last = machine.data?.samples.at(-1)
  const groups =
    !machine.isError && machine.data?.available && last && Date.now() - Date.parse(last.at) < 90_000
      ? machine.data.top
      : null
  return (
    <section aria-labelledby="cpu-groups" className="flex min-w-0 flex-col gap-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 id="cpu-groups" tabIndex={-1} className="text-lg font-medium tracking-tight">
          Top CPU users
        </h2>
        <Button asChild variant="link">
          <Link to="/applications" search={{ view: "resources" }}>
            Apps &amp; agents
          </Link>
        </Button>
      </div>
      <Card className="grow gap-0 py-0">
        <CardContent className="px-0">
          <p className="border-b px-4 py-3 text-xs text-muted-foreground">
            Share of VPS capacity since the previous sample, grouped by name.
          </p>
          {!groups?.length ? (
            <p className="p-4 text-sm text-muted-foreground">
              {groups ? "No measurable process activity." : "No recent process samples available."}
            </p>
          ) : (
            <ol className="divide-y">
              {groups.map(({ name, count, share }) => (
                <li
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem] items-center gap-3 px-4 py-3"
                  key={name}
                >
                  <span className="min-w-0 text-sm [overflow-wrap:anywhere]">
                    {name}
                    {count > 1 && <span className="text-xs text-muted-foreground"> × {count}</span>}
                  </span>
                  <Progress
                    aria-label={name + " CPU"}
                    value={Math.min(100, share)}
                    className="[&>[data-slot=progress-indicator]]:bg-info"
                  />
                  <span className="text-right font-medium tabular-nums">{share.toFixed(1)}%</span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
