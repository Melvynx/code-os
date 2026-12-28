import { AlertTriangleIcon, InboxIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

export function PageLoading({ label = "Loading environment" }: Readonly<{ label?: string }>) {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 xl:grid-cols-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} aria-hidden="true" className="h-72 rounded-xl" />
      ))}
    </div>
  )
}

export function PageError({ message, retry }: Readonly<{ message: string; retry: () => void }>) {
  return (
    <Alert variant="destructive">
      <AlertTriangleIcon />
      <AlertTitle>Unable to load the environment</AlertTitle>
      <AlertDescription className="min-w-0 [overflow-wrap:anywhere]">
        <p>{message}</p>
        <Button variant="outline" size="sm" onClick={retry}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: Readonly<{ title: string; description: string; action?: ReactNode }>) {
  return (
    <Empty className="border">
      <EmptyHeader className="min-w-0 max-w-full [overflow-wrap:anywhere]">
        <EmptyMedia variant="icon">
          <InboxIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  )
}
