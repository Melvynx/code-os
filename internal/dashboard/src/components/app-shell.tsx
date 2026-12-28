import { useRouterState } from "@tanstack/react-router"
import { RefreshCwIcon, SearchIcon, XIcon } from "lucide-react"
import { useEffect, useRef, type ReactNode } from "react"

import { useIsMobile } from "@/hooks/use-mobile"
import { useRefreshSnapshot } from "@/api/queries"
import { QuickJump } from "@/components/quick-jump"
import { Kbd } from "@/components/ui/kbd"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { AppSidebar, groups } from "@/components/app-sidebar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDashboardSearch } from "@/contexts/search-context"

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/projects": "Projects",
  "/applications": "Applications",
  "/git": "Git changes",
  "/screenshots": "Screenshots",
  "/skills-sync": "Skills sync",
  "/status": "Status",
  "/settings": "Settings",
}

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const compact = useIsMobile()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { query, setQuery } = useDashboardSearch()
  const refreshSnapshot = useRefreshSnapshot()
  const title = PAGE_TITLES[pathname] ?? "Command Center"

  const category = groups.find((group) => group.items.some((item) => item.url === pathname))?.title
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    document.title = title + " · Code OS"
  }, [title])
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || !search.current) return
      if (
        event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable],[role=dialog],[role=alertdialog]")
      )
        return
      event.preventDefault()
      search.current.focus()
    }
    document.addEventListener("keydown", shortcut)
    return () => document.removeEventListener("keydown", shortcut)
  }, [])

  return (
    <SidebarProvider defaultOpen={!document.cookie.split("; ").includes("sidebar_state=false")}>
      <a
        href="#main-content"
        className="fixed z-50 left-3 top-3 -translate-y-20 bg-primary px-3 py-2 font-mono text-xs text-primary-foreground focus:translate-y-0"
      >
        Skip to content
      </a>
      <AppSidebar />
      <SidebarInset id="main-content" tabIndex={-1} className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 max-sm:hidden data-vertical:h-4 data-vertical:self-auto" />
          <Breadcrumb className="hidden lg:block">
            <BreadcrumbList>
              {category && (
                <>
                  <BreadcrumbItem>{category}</BreadcrumbItem>
                  <BreadcrumbSeparator />
                </>
              )}
              <BreadcrumbItem>
                <BreadcrumbPage>{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ms-auto flex min-w-0 items-center gap-2 max-sm:grow">
            {pathname !== "/settings" && (
              <InputGroup className="sm:w-52 lg:w-64">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  ref={search}
                  type="search"
                  className="min-w-0 [&::-webkit-search-cancel-button]:hidden"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={compact ? "Filter…" : `Filter ${title.toLowerCase()}…`}
                  aria-label={`Search ${title.toLowerCase()}`}
                />
                {query ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      aria-label="Clear filter"
                      size="icon-sm"

                      onClick={() => {
                        setQuery("")
                        search.current?.focus()
                      }}
                    >
                      <XIcon aria-hidden />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : (
                  <InputGroupAddon align="inline-end" className="hidden sm:flex">
                    <Kbd aria-hidden>/</Kbd>
                  </InputGroupAddon>
                )}
              </InputGroup>
            )}
            <QuickJump />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => refreshSnapshot.mutate()}
                  disabled={refreshSnapshot.isPending}
                  aria-label="Refresh environment"
                >
                  {refreshSnapshot.isPending ? <Spinner /> : <RefreshCwIcon />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh environment</TooltipContent>
            </Tooltip>
            <span className="sr-only" role="status" aria-live="polite">
              {refreshSnapshot.isPending
                ? "Refreshing environment"
                : refreshSnapshot.isSuccess
                  ? "Environment refreshed"
                  : refreshSnapshot.isError
                    ? "Refresh failed"
                    : ""}
            </span>
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 sm:py-6 lg:px-6">
          {refreshSnapshot.isError && (
            <Alert variant="destructive">
              <AlertTitle>Refresh failed</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
                {refreshSnapshot.error.message}
                <Button variant="outline" onClick={() => refreshSnapshot.mutate()}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
