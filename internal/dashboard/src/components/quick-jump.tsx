import { useNavigate } from "@tanstack/react-router"
import { AppWindowIcon, CommandIcon, SettingsIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { useSnapshot } from "@/api/queries"
import { groups } from "@/components/app-sidebar"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { applicationDisplayName, runningApplications } from "@/lib/applications"

const pages = [
  ...groups.flatMap((group) => [...group.items]),
  { title: "Settings", url: "/settings", icon: SettingsIcon } as const,
]

function Destinations({ close }: { close: () => void }) {
  const navigate = useNavigate()
  const snapshot = useSnapshot()
  const running = runningApplications(snapshot.data?.applications ?? [])
  return (
    <Command loop label="Jump to a page or running app">
      <CommandInput placeholder="Find a page, running app or port…" />
      <CommandList>
        <CommandEmpty>No matching pages or running apps.</CommandEmpty>
        <CommandGroup heading="Pages">
          {pages.map(({ title, url, icon: Icon }) => (
            <CommandItem
              key={url}
              value={title}
              onSelect={() => {
                close()
                void navigate({ to: url })
              }}
            >
              <Icon aria-hidden />
              {title}
            </CommandItem>
          ))}
        </CommandGroup>
        {running.length > 0 && (
          <CommandGroup heading="Running apps">
            {running.map((app) => (
              <CommandItem
                key={app.id}
                value={app.id}
                keywords={[applicationDisplayName(app), app.projectName, String(app.port), app.name]}
                onSelect={() => {
                  close()
                  void navigate({
                    to: "/applications",
                    search: { view: "running", q: app.port ? String(app.port) : app.projectName },
                  })
                }}
              >
                <AppWindowIcon aria-hidden />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {applicationDisplayName(app)}
                  {app.port ? " · :" + app.port : ""}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
      <div className="hidden items-center gap-3 border-t px-3 py-2 text-xs text-muted-foreground sm:flex">
        <Kbd>↑ ↓</Kbd> Move <Kbd>Enter</Kbd> Open <Kbd>Esc</Kbd> Close
      </div>
    </Command>
  )
}

export function QuickJump() {
  const [open, setOpen] = useState(false)
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || (!event.metaKey && !event.ctrlKey) || event.altKey || event.isComposing)
        return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener("keydown", shortcut)
    return () => document.removeEventListener("keydown", shortcut)
  }, [])
  return (
    <>
      <Button
        variant="outline"
        className="max-sm:aspect-square max-sm:px-0"
        aria-label="Quick navigation"
        aria-keyshortcuts="Meta+K Control+K"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <CommandIcon aria-hidden />
        <span className="hidden sm:inline">Jump to</span>
        <Kbd className="hidden sm:inline-flex">{isMac ? "⌘K" : "Ctrl K"}</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Quick navigation"
        description="Open a page or find an application by name or port."
      >
        {open && <Destinations close={() => setOpen(false)} />}
      </CommandDialog>
    </>
  )
}
