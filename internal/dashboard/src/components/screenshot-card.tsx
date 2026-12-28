import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { Screenshot } from "@/api/schema"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatRelativeTime } from "@/lib/format"

export function screenshotMediaUrl(screenshot: Pick<Screenshot, "id">) {
  return `/media/${encodeURIComponent(screenshot.id)}`
}

export function ScreenshotCard({
  screenshot,
  sequence,
  compact = false,
  showContext = true,
}: Readonly<{ screenshot: Screenshot; sequence?: Screenshot[]; compact?: boolean; showContext?: boolean }>) {
  const source = screenshotMediaUrl(screenshot)
  const [viewer, setViewer] = useState<{ images: Screenshot[]; position: number } | null>(null)
  const active = viewer?.images[viewer.position] ?? screenshot
  const context = active.project || active.group || "Screenshot"
  function move(delta: number) {
    setViewer(
      (current) =>
        current && { ...current, position: Math.max(0, Math.min(current.position + delta, current.images.length - 1)) },
    )
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        const images = sequence ?? [screenshot]
        setViewer(open ? { images, position: images.findIndex((item) => item.id === screenshot.id) } : null)
      }}
    >
      <Card className="min-w-0 gap-0 py-0 has-focus-visible:ring-ring">
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="group block h-auto w-full min-w-0 overflow-hidden p-0 text-left whitespace-normal"
          >
            <span className={compact ? "block aspect-video overflow-hidden" : "block aspect-[16/10] overflow-hidden"}>
              <img
                src={source}
                alt={compact ? screenshot.name : ""}
                loading="lazy"
                decoding="async"
                className="size-full bg-muted object-contain transition-opacity group-hover:opacity-80"
              />
            </span>
            {!compact ? (
              <span className="block border-t p-4">
                <strong className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]">{screenshot.name}</strong>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {showContext ? `${context} · ` : ""}
                  {formatRelativeTime(screenshot.createdAt)}
                </span>
              </span>
            ) : null}
          </Button>
        </DialogTrigger>
      </Card>
      <DialogContent
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault()
            move(event.key === "ArrowLeft" ? -1 : 1)
          }
        }}
        className="max-h-[90dvh] grid-cols-1 overflow-y-auto overscroll-contain sm:max-w-5xl"
      >
        <DialogHeader className="min-w-0 pe-10 [overflow-wrap:anywhere]">
          <DialogTitle aria-live="polite">{active.name}</DialogTitle>
          <DialogDescription>
            {context} · {formatRelativeTime(active.createdAt)}
          </DialogDescription>
        </DialogHeader>
        <img
          key={active.id}
          src={screenshotMediaUrl(active)}
          alt={active.name}
          className="h-[56dvh] w-full rounded-md bg-muted object-contain sm:h-[64dvh]"
        />
        {viewer && viewer.images.length > 1 && (
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous screenshot"
              aria-keyshortcuts="ArrowLeft"
              disabled={viewer.position === 0}
              onClick={() => move(-1)}
            >
              <ChevronLeftIcon />
            </Button>
            <span role="status" className="text-sm tabular-nums text-muted-foreground">
              {viewer.position + 1} of {viewer.images.length}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next screenshot"
              aria-keyshortcuts="ArrowRight"
              disabled={viewer.position === viewer.images.length - 1}
              onClick={() => move(1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
