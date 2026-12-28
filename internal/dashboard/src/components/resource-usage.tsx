import { useState } from "react"
import { BotIcon } from "lucide-react"

import type { AgentProcess, Application } from "@/api/schema"
import { AppIcon } from "@/components/app-icon"
import { EmptyState } from "@/components/page-state"
import { ProcessControlDialog } from "@/components/process-control-dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  applicationDisplayName,
  applicationDomain,
  applicationMemory,
  applicationRole,
  applicationTitle,
} from "@/lib/applications"
import { formatBytes } from "@/lib/format"
import { applicationAccent } from "@/lib/identity-color"

type ResourceUsageProps = Readonly<{
  capacity?: { cores: number; memoryTotal: number }
  applications: Application[]
  agents: AgentProcess[]
  isApplicationPending?: (id: string) => boolean
  isAgentPending?: (id: string) => boolean
  onStopApplication: (id: string) => Promise<unknown>
  onTerminateAgent: (id: string) => Promise<unknown>
}>

type ResourceRow =
  | {
      kind: "application"
      id: string
      name: string
      detail: string
      cpuPercent: number
      memoryBytes: number
      application: Application
    }
  | {
      kind: "agent"
      id: string
      name: string
      detail: string
      cpuPercent: number
      memoryBytes: number
    }

export function ResourceUsage({
  capacity,
  applications,
  agents,
  isApplicationPending,
  isAgentPending,
  onStopApplication,
  onTerminateAgent,
}: ResourceUsageProps) {
  const [sort, setSort] = useState<"cpuPercent" | "memoryBytes">("cpuPercent")
  const rows = resourceRows(applications, agents).sort((a, b) => b[sort] - a[sort] || a.name.localeCompare(b.name))

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b">
        <div>
          <CardTitle asChild>
            <h2>Process usage</h2>
          </CardTitle>
          <CardDescription className="mt-1">
            CPU averages since launch. 100% uses one vCPU.
            {capacity && (
              <>
                {" "}
                Bars show each share of {capacity.cores} vCPUs and {formatBytes(capacity.memoryTotal)} RAM.
              </>
            )}
          </CardDescription>
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Sort by highest usage"
          value={sort}
          onValueChange={(next) => {
            if (next === "cpuPercent" || next === "memoryBytes") setSort(next)
          }}
        >
          <ToggleGroupItem value="cpuPercent">CPU</ToggleGroupItem>
          <ToggleGroupItem value="memoryBytes">Memory</ToggleGroupItem>
        </ToggleGroup>
      </CardHeader>
      {rows.length ? (
        <CardContent className="divide-y px-0">
          {rows.map((row) => {
            const name =
              row.kind === "application" ? applicationDisplayName(row.application) : row.name + " · " + row.detail
            return (
              <div
                key={row.kind + row.id}
                className="grid grid-cols-2 items-center gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1.6fr)_1fr_1fr_auto] lg:gap-6"
              >
                <div className="col-span-2 col-start-1 row-start-1 mr-16 flex min-w-0 items-center gap-3 lg:col-span-1 lg:mr-0">
                  {row.kind === "application" ? (
                    <AppIcon
                      application={row.application}
                      accent={applicationAccent(row.application, applications)}
                      size="sm"
                    />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <BotIcon className="size-4" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 grow [overflow-wrap:anywhere]">
                    <p className="font-medium">{row.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{row.detail}</p>
                  </div>
                </div>
                <ResourceBar
                  label="CPU"
                  value={row.cpuPercent.toFixed(1) + "%"}
                  share={capacity && row.cpuPercent / capacity.cores}
                />
                <ResourceBar
                  label="Memory"
                  value={formatBytes(row.memoryBytes)}
                  share={capacity && (row.memoryBytes / capacity.memoryTotal) * 100}
                />
                <div className="col-start-2 row-start-1 justify-self-end lg:col-start-4">
                  <ProcessControlDialog
                    action={row.kind}
                    name={name}
                    pending={
                      (row.kind === "agent" ? isAgentPending?.(row.id) : isApplicationPending?.(row.id)) ?? false
                    }
                    onConfirm={() => (row.kind === "agent" ? onTerminateAgent(row.id) : onStopApplication(row.id))}
                  />
                </div>
              </div>
            )
          })}
        </CardContent>
      ) : (
        <CardContent className="py-4">
          <EmptyState title="No processes in this view" description="Try another search or start an app in Portly." />
        </CardContent>
      )}
    </Card>
  )
}

function resourceRows(applications: Application[], agents: AgentProcess[]): ResourceRow[] {
  const running = applications.filter((application) => application.state === "running" && application.pid)
  const appRows: ResourceRow[] = running.map((application) => {
    const domain = applicationDomain(application)
    return {
      kind: "application",
      id: application.id,
      name: applicationTitle(application),
      detail: [applicationRole(application), domain, `PID ${application.pid}`].filter(Boolean).join(" · "),
      cpuPercent: application.cpuPercent,
      memoryBytes: applicationMemory(application),
      application,
    }
  })
  const agentRows: ResourceRow[] = agents.map((agent) => ({
    kind: "agent",
    id: agent.id,
    name: agent.name,
    detail: `PID ${agent.pid} · ${agent.processCount} process${agent.processCount === 1 ? "" : "es"}`,
    cpuPercent: agent.cpuPercent,
    memoryBytes: agent.memoryBytes,
  }))
  return [...appRows, ...agentRows]
}

function ResourceBar({ label, value, share }: { label: string; value: string; share?: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap justify-between gap-1 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{value}</span>
      </div>
      {share != null && (
        <Progress
          value={Math.min(100, Math.max(0, share))}
          aria-label={label + ": " + value}
          aria-valuetext={share.toFixed(1) + "% of server capacity"}
          className={
            label === "CPU"
              ? "[&_[data-slot=progress-indicator]]:bg-info"
              : "[&_[data-slot=progress-indicator]]:bg-memory"
          }
        />
      )}
    </div>
  )
}
