import { ArrowDownIcon, ArrowUpIcon, GitBranchIcon } from "lucide-react"

import type { Project, Worktree } from "@/api/schema"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatChangeCount, getGitChangeCount } from "@/lib/format"
import { cn } from "@/lib/utils"

const GIT_CHANGE_METRICS = [
  { key: "modified", label: "Modified", activeClassName: "text-git-modified" },
  { key: "added", label: "Added", activeClassName: "text-git-added" },
  { key: "deleted", label: "Deleted", activeClassName: "text-git-deleted" },
  { key: "untracked", label: "Untracked", activeClassName: "text-git-untracked" },
  { key: "conflicts", label: "Conflicts", activeClassName: "text-git-conflict" },
] as const

export function GitCard({ project, worktree }: Readonly<{ project: Project; worktree: Worktree }>) {
  const hasConflicts = worktree.git.conflicts > 0
  const changeCount = getGitChangeCount(worktree.git)
  const branch = worktree.git.branch || "Detached"
  const upstream = worktree.git.upstream || "upstream"

  return (
    <Card className={cn("min-w-0", hasConflicts && "ring-git-conflict")}>
      <CardHeader>
        <CardTitle asChild>
          <h2 className="[overflow-wrap:anywhere]">
            {project.name}{" "}
            <span className="mt-1 flex items-center gap-2 font-mono text-sm font-normal text-muted-foreground">
              <GitBranchIcon aria-hidden className="size-4 shrink-0 text-git-info" />
              {branch}
            </span>
          </h2>
        </CardTitle>
        <CardDescription className="col-span-full font-mono text-xs [overflow-wrap:anywhere]">
          {worktree.path}
        </CardDescription>
        <CardAction>
          <Badge variant={hasConflicts ? "conflict" : "modified"}>{formatChangeCount(changeCount)}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-wrap gap-4 sm:grid sm:grid-cols-5 sm:gap-2">
          {GIT_CHANGE_METRICS.map(({ key, label, activeClassName }) => {
            const value = worktree.git[key]
            const isActive = value > 0
            return (
              <div key={key} className={cn("flex items-baseline gap-1.5 sm:block", !isActive && "hidden")}>
                <dt className={cn("text-xs text-muted-foreground", isActive && activeClassName)}>{label}</dt>
                <dd
                  className={cn(
                    "text-sm font-medium tabular-nums sm:mt-1 sm:text-lg",
                    isActive ? activeClassName : "text-muted-foreground",
                  )}
                >
                  {value}
                </dd>
              </div>
            )
          })}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="neutral">{worktree.main ? "Main worktree" : "Linked worktree"}</Badge>
          {worktree.locked ? <Badge variant="warning">Locked</Badge> : null}
          {worktree.prunable ? <Badge variant="conflict">Prunable</Badge> : null}
          {worktree.git.ahead ? (
            <Badge className="h-auto max-w-full whitespace-normal [overflow-wrap:anywhere]" variant="info">
              <ArrowUpIcon aria-hidden="true" />
              {worktree.git.ahead} ahead of {upstream}
            </Badge>
          ) : null}
          {worktree.git.behind ? (
            <Badge className="h-auto max-w-full whitespace-normal [overflow-wrap:anywhere]" variant="neutral">
              <ArrowDownIcon aria-hidden="true" />
              {worktree.git.behind} behind {upstream}
            </Badge>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
