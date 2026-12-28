import { ChevronDownIcon, FolderGit2Icon } from "lucide-react"

import type { Project, Subproject } from "@/api/schema"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChangesLink, WorktreeList } from "@/components/worktree-list"
import { formatCount, matchesQuery } from "@/lib/format"
import { getProjectWorktrees, getProjectChangeCount } from "@/lib/worktrees"

function getSubprojectLabel(project: Project, subproject: Subproject, duplicate: boolean) {
  if (!duplicate) return subproject.name

  const relativePath = subproject.path.startsWith(`${project.path}/`)
    ? subproject.path.slice(project.path.length + 1)
    : subproject.path
  return relativePath || subproject.name
}

export function ProjectCard({ project, query }: Readonly<{ project: Project; query: string }>) {
  const changeCount = getProjectChangeCount(project)
  const worktreeCount = getProjectWorktrees(project).length

  const counts = new Map<string, number>()
  for (const item of project.subprojects) counts.set(item.name, (counts.get(item.name) ?? 0) + 1)
  const matches = project.subprojects.filter((item) => matchesQuery(query, [item.name, item.kind, item.path]))
  const items = query && matches.length ? matches : project.subprojects
  const limit = query && matches.length && matches.length < project.subprojects.length ? items.length : 3
  function list(entries: Subproject[]) {
    return (
      <ul aria-label="Subprojects" className="divide-y">
        {entries.map((item) => (
          <li key={item.path + ":" + item.name} className="flex items-start justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {getSubprojectLabel(project, item, (counts.get(item.name) ?? 0) > 1)}
            </span>
            <Badge variant="neutral">{item.kind}</Badge>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Card className="min-w-0 gap-3">
      <CardHeader>
        <CardTitle asChild>
          <h2 className="flex items-center gap-2 [overflow-wrap:anywhere]">
            <FolderGit2Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            {project.name}
          </h2>
        </CardTitle>
        <CardDescription className="col-span-full tabular-nums">
          {formatCount(worktreeCount, "worktree")} · {formatCount(project.subprojects.length, "subproject")}
        </CardDescription>
        <CardAction>
          <ChangesLink project={project} count={changeCount} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <WorktreeList project={project} />
        {items.length > 0 && (
          <div className="mt-3">
            {list(items.slice(0, limit))}
            {items.length > limit && (
              <Collapsible key={query}>
                <CollapsibleContent>{list(items.slice(limit))}</CollapsibleContent>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="group mt-1 w-full">
                    <span className="group-data-[state=open]:hidden">Show {items.length - limit} more</span>
                    <span className="hidden group-data-[state=open]:inline">Show fewer</span>
                    <ChevronDownIcon data-icon="inline-end" className="group-data-[state=open]:rotate-180" />
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
