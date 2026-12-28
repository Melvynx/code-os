import { Link, createFileRoute } from "@tanstack/react-router"

import { useStatusReport } from "@/api/status-queries"
import { CheckList } from "@/components/check-list"
import { FactCard } from "@/components/fact-card"
import { ImageProbe } from "@/components/image-probe"
import { EmptyState, PageError, PageLoading } from "@/components/page-state"
import { SectionHeading } from "@/components/section-heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader } from "@/components/ui/card"
import { useDashboardSearch } from "@/contexts/search-context"
import { formatCount, formatRelativeTime, matchesQuery } from "@/lib/format"
import { groupStatusChecks, imagePipelineHealthy } from "@/lib/status"

export const Route = createFileRoute("/status")({ component: StatusPage })

function StatusPage() {
  const query = useStatusReport()
  const { query: search, setQuery } = useDashboardSearch()

  if (query.isPending) return <PageLoading label="Loading environment status" />
  if (query.isError) return <PageError message={query.error.message} retry={() => void query.refetch()} />

  const report = query.data
  const checks = report.checks.filter((check) =>
    matchesQuery(search, [check.group, check.label, check.detail, check.status]),
  )
  const incidents = checks
    .filter((check) => check.status !== "pass")
    .sort((a, b) => Number(b.status === "fail") - Number(a.status === "fail"))
  const groups = groupStatusChecks(checks.filter((check) => check.status === "pass"))
  const images = report.images.recent.filter((image) =>
    matchesQuery(search, [image.name, image.path, image.issue, "images"]),
  )
  const showImages =
    images.length > 0 ||
    matchesQuery(search, [report.images.screenshotsRoot, report.images.filesRoot, "image pipeline"])
  const attention = report.warnings > 0 || !imagePipelineHealthy(report.images)
  const failed = report.failed > 0 || !report.healthy
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <SectionHeading
        level={1}
        title="Server status"
        description={"Checked " + formatRelativeTime(report.generatedAt)}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/screenshots">Open gallery</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/skills-sync">Skills sync</Link>
            </Button>
          </div>
        }
      />
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={failed ? "error" : attention ? "warning" : "success"}>
            {failed ? "Checks failed" : attention ? "Needs attention" : "Healthy"}
          </Badge>
          <CardDescription>
            {report.failed} failed · {formatCount(report.warnings, "warning")}
          </CardDescription>
        </CardHeader>
      </Card>
      {!checks.length && !showImages && (
        <EmptyState
          title="No matching checks"
          description="Search for a check, file or status."
          action={
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      )}
      {incidents.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionHeading title="Failed checks and warnings" />
          <CheckList checks={incidents} />
        </section>
      )}
      {showImages && (
        <section>
          <SectionHeading
            title="Image pipeline"
            description="Recent previews check whether Code OS can serve private images."
          />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FactCard
              label="Screenshots root"
              value={report.images.screenshotsRootExists ? report.images.screenshotsRoot : "Missing"}
              hint={`${report.images.indexedCount} indexed`}
            />
            <FactCard
              label="Private files root"
              value={report.images.filesRootExists ? report.images.filesRoot : "Missing"}
              hint={report.images.sharedRoots ? "Shared with screenshots" : `${report.images.filesImageCount} files`}
            />
            <FactCard
              label="Media bypass"
              value={
                report.images.bypassPrivate
                  ? "Private key present"
                  : report.images.bypassConfigured
                    ? "Key is not 0600"
                    : "Not configured"
              }
            />
            <FactCard
              label="Decode"
              value={`${report.images.decodableCount} valid`}
              hint={`${report.images.emptyCount} empty · ${report.images.undecodableCount} broken`}
            />
          </div>
          {images.length ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {images.map((sample) => (
                <ImageProbe key={sample.path} sample={sample} />
              ))}
            </div>
          ) : search.trim() ? null : (
            <div className="mt-5">
              <EmptyState
                title="No images indexed"
                description="Write a screenshot or evidence file under the configured roots to verify delivery."
              />
            </div>
          )}
        </section>
      )}

      {groups.map((group) => (
        <section key={group.id}>
          <SectionHeading title={group.label} />
          <div className="mt-5">
            <CheckList checks={group.checks} />
          </div>
        </section>
      ))}
    </div>
  )
}
