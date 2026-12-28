import { createFileRoute } from "@tanstack/react-router"

import { useMachine } from "@/api/machine"
import {
  useAppCleanup,
  usePendingStops,
  useSnapshot,
  useStopAllApplications,
  useStopApplication,
  useTerminateAgent,
} from "@/api/queries"
import { AppCleanupPanel } from "@/components/app-cleanup-panel"
import { ApplicationCard } from "@/components/application-card"
import { ApplicationTable } from "@/components/application-table"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { ProcessControlDialog } from "@/components/process-control-dialog"
import { ResourceChart } from "@/components/resource-chart"
import { ResourceUsage } from "@/components/resource-usage"
import { SectionHeading } from "@/components/section-heading"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDashboardSearch } from "@/contexts/search-context"
import { applicationMatchesQuery, hasApplicationIssue, runningApplications, sortApplications } from "@/lib/applications"
import { formatCount, matchesQuery } from "@/lib/format"

const views = ["running", "issues", "all", "resources"] as const
type View = (typeof views)[number]

export const Route = createFileRoute("/applications")({
  validateSearch: (search): { view?: View; app?: string } => ({
    app: typeof search.app === "string" ? search.app : undefined,
    view: views.find((value) => value === search.view),
  }),
  component: ApplicationsPage,
})

function ApplicationsPage() {
  const { view = "running", app: selected } = Route.useSearch()
  const navigate = Route.useNavigate()
  const machine = useMachine()
  const snapshot = useSnapshot()
  const cleanup = useAppCleanup()
  const pending = usePendingStops()
  const stop = useStopApplication()
  const stopAll = useStopAllApplications()
  const terminate = useTerminateAgent()
  const { query, setQuery } = useDashboardSearch()

  if (snapshot.isPending) return <PageLoading />
  if (snapshot.isError) return <PageError message={snapshot.error.message} retry={() => void snapshot.refetch()} />

  const apps = snapshot.data.applications.filter((app) => applicationMatchesQuery(app, query))
  const agents = snapshot.data.agents.filter((agent) => matchesQuery(query, [agent.name, agent.command, agent.pid]))
  const running = sortApplications(runningApplications(apps))
  const issues = apps.filter(hasApplicationIssue)
  const error = stop.error ?? stopAll.error ?? terminate.error
  const setView = (value: string, q = query) =>
    void navigate({ search: { q: q || undefined, view: views.find((v) => v === value) } })
  const reset = (
    <Button
      variant="outline"
      onClick={() => {
        setView("all", "")
      }}
    >
      Clear filters
    </Button>
  )
  const controls = {
    isApplicationPending: pending.app,
    onStopApplication: (id: string) => stop.mutateAsync(id),
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <SectionHeading level={1} title="Applications" description="Manage Portly apps and inspect resource usage." />
      <AppCleanupPanel query={cleanup} />
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Stop could not be confirmed</AlertTitle>
          <AlertDescription>
            {error.name === "TimeoutError" ? "Refresh to check whether the process is still running." : error.message}
          </AlertDescription>
        </Alert>
      )}
      <Tabs value={view} onValueChange={setView} className="min-w-0 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList
            aria-label="Applications"
            className="max-sm:grid max-sm:h-auto! max-sm:w-full max-sm:grid-cols-2 max-sm:gap-1"
          >
            <TabsTrigger value="running">Running {running.length}</TabsTrigger>
            <TabsTrigger value="issues">Issues {issues.length}</TabsTrigger>
            <TabsTrigger value="all">All {apps.length}</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
          </TabsList>
          {view === "all" && !query.trim() && running.length > 0 && (
            <ProcessControlDialog
              action="all"
              name={formatCount(running.length, "running app")}
              pending={pending.all}
              disabled={pending.anyApp}
              size="default"
              onConfirm={() => stopAll.mutateAsync()}
            />
          )}
        </div>
        <TabsContent value="running">
          {running.length ? (
            <Card className="gap-0 divide-y py-0">
              {running.map((app) => (
                <ApplicationCard
                  key={app.id}
                  application={app}
                  peers={running}
                  pending={pending.app(app.id)}
                  onStop={controls.onStopApplication}
                />
              ))}
            </Card>
          ) : (
            <EmptyState title="No running apps" description="Check other apps in the full inventory." action={reset} />
          )}
        </TabsContent>
        {(["issues", "all"] as const).map((key) => {
          const rows = key === "issues" ? issues.filter((item) => !selected || selected === item.id) : apps
          return (
            <TabsContent key={key} value={key}>
              {key === "issues" && selected && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">
                    {rows.length ? "Selected incident" : "This incident is no longer in view."}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setView("issues", "")
                    }}
                  >
                    Show all issues
                  </Button>
                </div>
              )}
              {rows.length ? (
                <Card className="gap-0 py-0">
                  <ApplicationTable
                    applications={rows}
                    isApplicationPending={pending.app}
                    onStop={controls.onStopApplication}
                  />
                </Card>
              ) : (
                <EmptyState
                  title={query ? "No apps match" : "No apps to show"}
                  description={
                    key === "issues"
                      ? "No failed or unhealthy apps in this view."
                      : "Clear the search or register an app in Portly."
                  }
                  action={reset}
                />
              )}
            </TabsContent>
          )
        })}
        <TabsContent value="resources" className="flex min-w-0 flex-col gap-5">
          <ResourceUsage
            capacity={machine.data?.available ? machine.data.samples.at(-1) : undefined}
            applications={apps}
            agents={agents}
            {...controls}
            isAgentPending={pending.agent}
            onTerminateAgent={(id) => terminate.mutateAsync(id)}
          />
          <ResourceChart query={query} clearSearch={() => setQuery("")} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
