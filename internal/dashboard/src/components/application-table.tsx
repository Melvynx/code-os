import { ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ApplicationActions } from "@/components/application-actions"

import type { Application } from "@/api/schema"
import { AppIcon } from "@/components/app-icon"
import { ProcessControlDialog } from "@/components/process-control-dialog"
import { ApplicationStatusBadge } from "@/components/status-badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  applicationDisplayName,
  applicationDomain,
  applicationHostLabel,
  applicationHref,
  applicationMemory,
  applicationRole,
  applicationTitle,
  sortApplications,
} from "@/lib/applications"
import { formatBytes } from "@/lib/format"
import { applicationAccent } from "@/lib/identity-color"

type ApplicationTableProps = Readonly<{
  applications: Application[]
  compact?: boolean
  isApplicationPending?: (id: string) => boolean
  onStop?: (id: string) => Promise<unknown>
}>

export function ApplicationTable({
  applications,
  compact = false,
  isApplicationPending,
  onStop,
}: ApplicationTableProps) {
  const rows = sortApplications(applications)

  if (compact)
    return (
      <ul className="divide-y">
        {rows.map((app) => {
          const href = applicationHref(app)
          return (
            <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <AppIcon application={app} accent={applicationAccent(app, rows)} size="sm" />
                <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                  {href ? (
                    <a className="font-medium hover:underline" href={href} target="_blank" rel="noreferrer">
                      {applicationTitle(app)} · {applicationRole(app)}
                    </a>
                  ) : (
                    <span className="font-medium">
                      {applicationTitle(app)} · {applicationRole(app)}
                    </span>
                  )}
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {app.port ? ":" + app.port : "No port"} · {formatBytes(applicationMemory(app))}
                  </p>
                </div>
              </div>
              <ApplicationStatusBadge application={app} />
            </li>
          )
        })}
      </ul>
    )
  return (
    <Table className="max-lg:block">
      <caption className="sr-only">Applications supervised by Portly</caption>
      <TableHeader className="max-lg:sr-only">
        <TableRow>
          <TableHead className="px-4">Application</TableHead>
          <TableHead className="px-4">Port</TableHead>
          <TableHead className="px-4">Status</TableHead>
          <TableHead className="px-4">Memory</TableHead>
          <TableHead className="px-4">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="max-lg:block">
        {rows.map((application) => {
          const domain = applicationDomain(application)
          const host = applicationHostLabel(application)
          return (
            <TableRow
              key={application.id}
              className="max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:gap-3 max-lg:p-4 max-lg:[&>td]:p-0"
            >
              <TableCell className="px-4 py-3 align-top whitespace-normal max-lg:w-full [overflow-wrap:anywhere]">
                <div className="flex min-w-0 items-start gap-3">
                  <AppIcon application={application} accent={applicationAccent(application, rows)} size="sm" />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {applicationTitle(application)} / {applicationRole(application)}
                    </p>
                    <p className="mt-0.5 text-sm text-foreground/75">{domain || host || application.projectName}</p>
                    {application.command && (
                      <Collapsible className="mt-1 text-xs text-muted-foreground">
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="xs" className="group -ml-2">
                            <ChevronRightIcon
                              aria-hidden
                              data-icon="inline-start"
                              className="group-data-open:rotate-90"
                            />
                            Command
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <code className="block select-all whitespace-pre-wrap [overflow-wrap:anywhere]">
                            {application.command}
                          </code>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3 align-top font-mono tabular-nums">
                <span className="lg:hidden">Port </span>
                {application.port || "—"}
              </TableCell>
              <TableCell className="px-4 py-3 align-top">
                <ApplicationStatusBadge application={application} />
              </TableCell>
              <TableCell className="px-4 py-3 align-top font-mono tabular-nums text-muted-foreground">
                {formatBytes(applicationMemory(application))}
              </TableCell>
              <TableCell className="px-4 py-3 align-top text-right max-lg:ml-auto">
                <div className="flex justify-end gap-2">
                  <ApplicationActions app={application} />
                  {onStop && application.state === "running" ? (
                    <ProcessControlDialog
                      size="default"
                      action="application"
                      name={applicationDisplayName(application)}
                      pending={isApplicationPending?.(application.id) ?? false}
                      onConfirm={() => onStop(application.id)}
                    />
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
