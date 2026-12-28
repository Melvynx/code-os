import { ApplicationActions } from "@/components/application-actions"

import type { Application } from "@/api/schema"
import { AppIcon } from "@/components/app-icon"
import { ProcessControlDialog } from "@/components/process-control-dialog"
import { ApplicationStatusBadge } from "@/components/status-badge"
import {
  applicationDisplayName,
  applicationDomain,
  applicationHostLabel,
  applicationMemory,
  applicationRole,
  applicationTitle,
} from "@/lib/applications"
import { formatBytes } from "@/lib/format"
import { applicationAccent } from "@/lib/identity-color"

type ApplicationCardProps = Readonly<{
  application: Application
  peers?: Application[]
  pending?: boolean
  onStop?: (id: string) => Promise<unknown>
}>

export function ApplicationCard({ application, peers, pending = false, onStop }: ApplicationCardProps) {
  const domain = applicationDomain(application)
  const host = applicationHostLabel(application)
  const memory = formatBytes(applicationMemory(application))
  const accent = applicationAccent(application, peers ?? [application])

  return (
    <article className="grid min-w-0 items-center gap-x-4 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_10rem_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <AppIcon application={application} accent={accent} />
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-medium">
              {applicationTitle(application)} <span className="text-muted-foreground">/</span>{" "}
              {applicationRole(application)}
            </h2>
            <ApplicationStatusBadge application={application} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {application.port > 0 && (
              <span className="font-mono tabular-nums text-foreground">:{application.port}</span>
            )}
            {domain && <span>{domain}</span>}
            {host && host !== domain && <span>{host}</span>}
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Avg CPU</dt>
          <dd>{application.cpuPercent.toFixed(1)}%</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Memory</dt>
          <dd>{memory}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2 lg:justify-end">
        <ApplicationActions app={application} />
        {onStop && application.state === "running" && (
          <ProcessControlDialog
            size="default"
            action="application"
            name={applicationDisplayName(application)}
            pending={pending}
            onConfirm={() => onStop(application.id)}
          />
        )}
      </div>
    </article>
  )
}
