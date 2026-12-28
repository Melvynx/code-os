import { Link, createFileRoute } from "@tanstack/react-router"

import { useSnapshot } from "@/api/queries"
import { GitCard } from "@/components/git-card"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { SectionHeading } from "@/components/section-heading"
import { Button } from "@/components/ui/button"
import { useDashboardSearch } from "@/contexts/search-context"
import { formatCount, matchesQuery } from "@/lib/format"
import { getDirtyWorktrees } from "@/lib/worktrees"

export const Route = createFileRoute("/git")({
  validateSearch: (search): { project?: string; worktree?: string } => ({
    project: (typeof search.project === "string" && search.project) || undefined,
    worktree: (typeof search.worktree === "string" && search.worktree) || undefined,
  }),
  component: GitPage,
})

function GitPage() {
  const scope = Route.useSearch()
  const snapshotQuery = useSnapshot()
  const { query, setQuery } = useDashboardSearch()

  if (snapshotQuery.isPending) return <PageLoading />
  if (snapshotQuery.isError)
    return <PageError message={snapshotQuery.error.message} retry={() => void snapshotQuery.refetch()} />

  const scoped = !!(scope.project || scope.worktree)
  const dirtyWorktrees = getDirtyWorktrees(snapshotQuery.data.projects).filter(
    ({ project, worktree }) =>
      (!scope.project || scope.project === project.id) && (!scope.worktree || scope.worktree === worktree.id),
  )
  const worktrees = dirtyWorktrees.filter(({ project, worktree }) =>
    matchesQuery(query, [project.name, worktree.path, worktree.git.branch, worktree.git.upstream]),
  )
  const trimmedQuery = query.trim()
  const resultSummary = trimmedQuery
    ? `${worktrees.length} of ${formatCount(dirtyWorktrees.length, "dirty worktree")} match`
    : formatCount(dirtyWorktrees.length, "dirty worktree")

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        level={1}
        title="Git changes"
        description={
          scoped
            ? "Changes for the selected " + (scope.worktree ? "worktree." : "project.")
            : "A read-only view of work in progress across every Git worktree."
        }
        action={
          <p role="status" className="text-sm text-muted-foreground tabular-nums">
            {resultSummary}
          </p>
        }
      />
      {scoped && (
        <Button asChild variant="outline" className="self-start">
          <Link to="/git" search={{}}>
            Show all changes
          </Link>
        </Button>
      )}
      {worktrees.length ? (
        <section aria-label="Modified worktrees" className="grid items-start gap-4 xl:grid-cols-2">
          {worktrees.map(({ project, worktree }) => (
            <GitCard key={worktree.id} project={project} worktree={worktree} />
          ))}
        </section>
      ) : trimmedQuery ? (
        <EmptyState
          title={`No dirty worktrees match “${trimmedQuery}”`}
          description="Search matches project names, paths, branches, and upstreams."
          action={
            <Button variant="outline" size="sm" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <EmptyState
          title={scoped ? "No changes found for this selection" : "Every worktree is clean"}
          description="Changes appear here as soon as a worktree is modified."
        />
      )}
    </div>
  )
}
