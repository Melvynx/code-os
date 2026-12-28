import { createFileRoute } from "@tanstack/react-router"

import { useSnapshot } from "@/api/queries"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { ProjectCard } from "@/components/project-card"
import { SectionHeading } from "@/components/section-heading"
import { Button } from "@/components/ui/button"
import { useDashboardSearch } from "@/contexts/search-context"
import { formatCount, matchesQuery } from "@/lib/format"

export const Route = createFileRoute("/projects")({ component: ProjectsPage })

function ProjectsPage() {
  const snapshotQuery = useSnapshot()
  const { query, setQuery } = useDashboardSearch()

  if (snapshotQuery.isPending) return <PageLoading />
  if (snapshotQuery.isError)
    return <PageError message={snapshotQuery.error.message} retry={() => void snapshotQuery.refetch()} />

  const allProjects = snapshotQuery.data.projects
  const projects = allProjects.filter((project) =>
    matchesQuery(query, [
      project.name,
      project.path,
      project.git.branch,
      ...project.worktrees.flatMap((worktree) => [worktree.path, worktree.git.branch]),
      ...project.subprojects.flatMap((subproject) => [subproject.name, subproject.kind, subproject.path]),
    ]),
  )
  const trimmedQuery = query.trim()
  const resultSummary = trimmedQuery
    ? `${projects.length} of ${formatCount(allProjects.length, "project")} match`
    : formatCount(allProjects.length, "project")

  return (
    <div className="flex flex-col gap-6">
      <SectionHeading
        level={1}
        title="Projects"
        description="Browse repositories, linked worktrees and subprojects."
        action={
          <p role="status" className="text-sm text-muted-foreground tabular-nums">
            {resultSummary}
          </p>
        }
      />
      {projects.length ? (
        <section aria-label="Discovered projects" className="grid items-start gap-4 xl:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} query={trimmedQuery} />
          ))}
        </section>
      ) : trimmedQuery ? (
        <EmptyState
          title={`No projects match “${trimmedQuery}”`}
          description="Search matches project names, paths, branches, and subprojects."
          action={
            <Button variant="outline" size="sm" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No repositories found"
          description="Add a folder containing Git repositories to projectsRoots in the Code OS configuration, then refresh the environment."
        />
      )}
    </div>
  )
}
