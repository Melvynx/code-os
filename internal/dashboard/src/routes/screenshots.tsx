import { createFileRoute } from "@tanstack/react-router"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useRef, useState } from "react"

import { useSnapshot } from "@/api/queries"
import type { Screenshot } from "@/api/schema"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { ScreenshotCard } from "@/components/screenshot-card"
import { SectionHeading } from "@/components/section-heading"
import { Button } from "@/components/ui/button"
import { useDashboardSearch } from "@/contexts/search-context"
import { formatCount, matchesQuery } from "@/lib/format"
import { groupScreenshotsByFeature } from "@/lib/screenshots"

export const Route = createFileRoute("/screenshots")({ component: ScreenshotsPage })

const pageSize = 24

function ScreenshotsPage() {
  const snapshot = useSnapshot()
  const { query, setQuery } = useDashboardSearch()
  if (snapshot.isPending) return <PageLoading />
  if (snapshot.isError) return <PageError message={snapshot.error.message} retry={() => void snapshot.refetch()} />

  const screenshots = snapshot.data.screenshots.filter((image) =>
    matchesQuery(query, [image.name, image.project, image.group]),
  )
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <SectionHeading level={1} title="Screenshots" description="Private captures grouped by project or run." />
      {screenshots.length ? (
        <Gallery key={query} screenshots={screenshots} />
      ) : (
        <EmptyState
          title={query ? "No matching screenshots" : "No screenshots yet"}
          description={
            query ? "Search by file name, project or run." : "New captures will appear after the next refresh."
          }
          action={
            query && (
              <Button variant="outline" onClick={() => setQuery("")}>
                Clear search
              </Button>
            )
          }
        />
      )}
    </div>
  )
}

function Gallery({ screenshots }: { screenshots: Screenshot[] }) {
  const first = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)
  const groups = groupScreenshotsByFeature(screenshots)
  const byName = new Map(groups.map((group) => [group.name, group.screenshots]))
  const start = Math.min(page, Math.ceil(screenshots.length / pageSize) - 1) * pageSize
  const end = Math.min(start + pageSize, screenshots.length)
  const visible = groupScreenshotsByFeature(groups.flatMap((group) => group.screenshots).slice(start, end))

  function navigate(delta: number, fromBottom: boolean) {
    setPage(start / pageSize + delta)
    if (!fromBottom && (delta > 0 ? end + pageSize < screenshots.length : start > pageSize)) return
    requestAnimationFrame(() => {
      first.current?.querySelector("button")?.focus({ preventScroll: true })
      first.current?.scrollIntoView({ block: "start" })
    })
  }

  function pagination(label: string) {
    return (
      <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-2">
        <p role={label === "Gallery pages" ? "status" : undefined} className="text-sm text-muted-foreground">
          {start + 1}–{end} of {formatCount(screenshots.length, "screenshot")}
        </p>
        {screenshots.length > pageSize && (
          <div className="flex gap-2">
            <Button variant="outline" disabled={!start} onClick={() => navigate(-1, label !== "Gallery pages")}>
              <ChevronLeftIcon data-icon="inline-start" />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={end === screenshots.length}
              onClick={() => navigate(1, label !== "Gallery pages")}
            >
              Next
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        )}
      </nav>
    )
  }

  return (
    <>
      {pagination("Gallery pages")}
      <div ref={first} className="flex scroll-mt-4 flex-col gap-8">
        {visible.map((group, index) => (
          <section key={group.name} aria-labelledby={"run-" + index} className="flex min-w-0 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3 border-b pb-3">
              <h2 id={"run-" + index} className="min-w-0 text-base font-medium [overflow-wrap:anywhere]">
                {group.name}
              </h2>
              <span className="shrink-0 text-xs text-muted-foreground">{byName.get(group.name)?.length} total</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {group.screenshots.map((image) => (
                <ScreenshotCard
                  key={image.id}
                  screenshot={image}
                  sequence={byName.get(group.name)}
                  showContext={false}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      {screenshots.length > pageSize && pagination("More gallery pages")}
    </>
  )
}
