import { CopyIcon, EllipsisIcon, ExternalLinkIcon, LinkIcon, TerminalIcon } from "lucide-react"
import { toast } from "sonner"

import type { Application } from "@/api/schema"
import { ButtonGroup } from "@/components/ui/button-group"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { applicationDisplayName, applicationHref } from "@/lib/applications"

export function ApplicationActions({ app }: { app: Application }) {
  const href = applicationHref(app)
  const name = applicationDisplayName(app) + (app.port ? " on port " + app.port : "")
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(label + " copied")
    } catch {
      toast.error("Clipboard unavailable. Select the value and copy it manually.")
    }
  }
  return (
    <ButtonGroup aria-label={"Actions for " + name}>
      {href && (
        <Button asChild variant="outline">
          <a aria-label={"Open " + name} href={href} target="_blank" rel="noreferrer">
            Open
            <ExternalLinkIcon data-icon="inline-end" />
          </a>
        </Button>
      )}
      {(!!href || !!app.port || !!app.command) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label={"Copy details for " + name}>
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuGroup>
              {href && (
                <DropdownMenuItem onSelect={() => void copy("URL", href)}>
                  <LinkIcon />
                  Copy URL
                </DropdownMenuItem>
              )}
              {!!app.port && (
                <DropdownMenuItem onSelect={() => void copy("Port", String(app.port))}>
                  <CopyIcon />
                  Copy port {app.port}
                </DropdownMenuItem>
              )}
              {app.command && (
                <DropdownMenuItem onSelect={() => void copy("Command", app.command)}>
                  <TerminalIcon />
                  Copy command
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </ButtonGroup>
  )
}
