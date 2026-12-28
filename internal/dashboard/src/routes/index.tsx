import { Link, createFileRoute } from "@tanstack/react-router"
import { AlertTriangleIcon } from "lucide-react"

import { useSnapshot } from "@/api/queries"
import { ApplicationTable } from "@/components/application-table"
import { ServerOverview, TopCPU } from "@/components/server-overview"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { ScreenshotCard } from "@/components/screenshot-card"
import { SectionHeading } from "@/components/section-heading"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { useDashboardSearch } from "@/contexts/search-context"
import { applicationMatchesQuery, hasApplicationIssue, sortApplications } from "@/lib/applications"
import { formatChangeCount, formatCount, getGitChangeCount, matchesQuery } from "@/lib/format"
import { getDirtyWorktrees } from "@/lib/worktrees"

export const Route = createFileRoute("/")({ component: OverviewPage })

function OverviewPage() {
  const snapshotQuery = useSnapshot()
  const query = useDashboardSearch().query.trim()

  if (snapshotQuery.isPending) return <PageLoading />
  if (snapshotQuery.isError)
    return <PageError message={snapshotQuery.error.message} retry={() => void snapshotQuery.refetch()} />

  const { projects, applications, screenshots, warnings } = snapshotQuery.data
  const dirtyWorktrees = getDirtyWorktrees(projects)
  const visibleApps = sortApplications(
    applications.filter(
      (application) => (query || application.state === "running") && applicationMatchesQuery(application, query),
    ),
  )
  const visibleChanges = dirtyWorktrees.filter(({ project, worktree }) =>
    matchesQuery(query, [project.name, worktree.path, worktree.git.branch]),
  )
  const visibleScreenshots = screenshots.filter((screenshot) =>
    matchesQuery(query, [screenshot.name, screenshot.project, screenshot.group]),
  )
  const incidents = applications.filter(hasApplicationIssue)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {query && (
        <nav className="flex flex-wrap items-center gap-x-4 border-b pb-2" aria-label="Filtered results">
          <span role="status" className="text-sm font-medium">
            {formatCount(visibleApps.length + visibleChanges.length + visibleScreenshots.length, "result")}
            <span className="sr-only"> for {query}</span>
          </span>
          {[
            { id: "running-apps-title", count: visibleApps.length, label: "app" },
            { id: "git-overview-title", count: visibleChanges.length, label: "worktree" },
            { id: "screenshots-overview-title", count: visibleScreenshots.length, label: "screenshot" },
          ].map(({ id, count, label }) => (
            <Button key={id} asChild variant="link" className="px-0 tabular-nums underline">
              <a href={"#" + id}>{formatCount(count, label)}</a>
            </Button>
          ))}
        </nav>
      )}
      <ServerOverview
        running={applications.filter((app) => app.state === "running").length}
        total={applications.length}
        incidents={incidents}
      />

      {warnings.length ? (
        <Alert variant="destructive">
          <AlertTriangleIcon />
          <AlertTitle>Diagnostics</AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1 text-xs [overflow-wrap:anywhere]">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
        <TopCPU />
        <section aria-labelledby="running-apps-title" className="flex min-w-0 flex-col">
          <SectionHeading
            id="running-apps-title"
            title={query ? "Matching applications" : "Running applications"}
            action={
              <Button asChild variant="link">
                <Link to="/applications" search={{ view: query ? "all" : "running", q: query || undefined }}>
                  View all
                </Link>
              </Button>
            }
          />
          <Card className={visibleApps.length ? "mt-4 grow gap-0 py-0" : "mt-4"}>
            {visibleApps.length ? (
              <ApplicationTable applications={visibleApps.slice(0, 5)} compact />
            ) : (
              <EmptyState
                title={query ? "No matching applications" : "No running applications"}
                description={query ? "Try a different name or port." : "Open Applications to see all managed servers."}
              />
            )}
          </Card>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="git-overview-title">
          <SectionHeading
            id="git-overview-title"
            title="Git changes"
            action={
              <Button asChild variant="link">
                <Link to="/git" search={{ q: query || undefined }}>
                  View all
                </Link>
              </Button>
            }
          />
          {visibleChanges.length ? (
            <ItemGroup className="mt-5">
              {visibleChanges.slice(0, 5).map(({ project, worktree }) => (
                <Item key={worktree.id} variant="outline">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none [overflow-wrap:anywhere]">{project.name}</ItemTitle>
                    <ItemDescription className="line-clamp-none text-xs [overflow-wrap:anywhere]">
                      {worktree.git.branch || "Detached"} · {worktree.path}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant={worktree.git.conflicts ? "conflict" : "modified"}>
                      {formatChangeCount(getGitChangeCount(worktree.git))}
                    </Badge>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          ) : (
            <div className="mt-5">
              <EmptyState
                title={query ? "No matching changes" : "Every worktree is clean"}
                description={query ? "Try another branch or project name." : "Modified worktrees will appear here."}
              />
            </div>
          )}
        </section>

        <section aria-labelledby="screenshots-overview-title">
          <SectionHeading
            id="screenshots-overview-title"
            title="Recent screenshots"
            action={
              <Button asChild variant="link">
                <Link to="/screenshots" search={{ q: query || undefined }}>
                  Open gallery
                </Link>
              </Button>
            }
          />
          {visibleScreenshots.length ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleScreenshots.slice(0, 6).map((screenshot) => (
                <ScreenshotCard key={screenshot.id} screenshot={screenshot} sequence={visibleScreenshots} compact />
              ))}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                title={query ? "No matching screenshots" : "No screenshots indexed"}
                description="No visual artifact matches this search."
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
