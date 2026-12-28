import { Link } from "@tanstack/react-router"
import { ChevronRightIcon, GitBranchIcon } from "lucide-react"

import type { Project } from "@/api/schema"
import { Badge } from "@/components/ui/badge"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { formatChangeCount, getGitChangeCount } from "@/lib/format"
import { getProjectWorktrees } from "@/lib/worktrees"

export function ChangesLink({ project, worktreeId, count }: { project: Project; worktreeId?: string; count: number }) {
  if (!count) return <Badge variant="success">Clean</Badge>
  return (
    <Badge
      asChild
      variant="modified"
      className="relative overflow-visible hover:underline after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2"
    >
      <Link
        to="/git"
        search={{ project: project.id, worktree: worktreeId }}
        aria-label={`View ${formatChangeCount(count)} in ${project.name}${worktreeId ? " · " + worktreeId : ""}`}
      >
        {formatChangeCount(count)} <ChevronRightIcon data-icon="inline-end" aria-hidden />
      </Link>
    </Badge>
  )
}

export function WorktreeList({ project }: Readonly<{ project: Project }>) {
  const worktrees = getProjectWorktrees(project)

  return (
    <ItemGroup aria-label="Worktrees">
      {worktrees.map((worktree) => {
        const changeCount = getGitChangeCount(worktree.git)
        return (
          <Item
            key={worktree.id}
            role="listitem"
            variant="outline"
            className="grid grid-cols-[auto_minmax(0,1fr)] items-start"
          >
            <ItemMedia>
              <GitBranchIcon aria-hidden="true" className="text-git-info" />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <ItemTitle className="line-clamp-none max-w-full flex-wrap font-mono [overflow-wrap:anywhere]">
                {worktree.git.branch || "Detached"}
                {worktree.main ? <Badge variant="neutral">Main</Badge> : null}
                {worktree.locked ? <Badge variant="warning">Locked</Badge> : null}
                {worktree.prunable ? <Badge variant="conflict">Prunable</Badge> : null}
              </ItemTitle>
              <ItemDescription className="line-clamp-none font-mono text-xs [overflow-wrap:anywhere]">
                {worktree.path}
              </ItemDescription>
            </ItemContent>
            {worktrees.length > 1 && (
              <ItemActions className="col-start-2">
                <ChangesLink project={project} worktreeId={worktree.id} count={changeCount} />
              </ItemActions>
            )}
          </Item>
        )
      })}
    </ItemGroup>
  )
}
