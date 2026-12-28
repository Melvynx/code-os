import type { StatusCheck } from "@/api/status"
import { Badge } from "@/components/ui/badge"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { cn } from "@/lib/utils"

const TONE = {
  pass: { badge: "success" as const, dot: "bg-success", label: "Pass" },
  warn: { badge: "warning" as const, dot: "bg-warning", label: "Warning" },
  fail: { badge: "error" as const, dot: "bg-destructive", label: "Fail" },
}

export function CheckList({ checks }: Readonly<{ checks: StatusCheck[] }>) {
  return (
    <ItemGroup className="gap-0 divide-y rounded-lg border bg-card">
      {checks.map((check) => {
        const tone = TONE[check.status]
        return (
          <Item key={`${check.group}-${check.id}-${check.label}`} className="rounded-none">
            <ItemMedia>
              <span aria-hidden="true" className={cn("size-2", tone.dot)} />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <ItemTitle className="line-clamp-none [overflow-wrap:anywhere]">{check.label}</ItemTitle>
              <ItemDescription className="line-clamp-none text-xs leading-5 [overflow-wrap:anywhere]">
                {check.detail}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Badge variant={tone.badge}>{tone.label}</Badge>
            </ItemActions>
          </Item>
        )
      })}
    </ItemGroup>
  )
}
