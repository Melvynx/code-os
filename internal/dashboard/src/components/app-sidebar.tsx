import { Link, useRouterState } from "@tanstack/react-router"
import {
  ActivityIcon,
  AppWindowIcon,
  CameraIcon,
  FolderGit2Icon,
  FolderSyncIcon,
  GitCompareArrowsIcon,
  LayoutDashboardIcon,
  ChevronsUpDownIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  SettingsIcon,
  SquareTerminalIcon,
} from "lucide-react"

import { useTheme } from "next-themes"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useMachine } from "@/api/machine"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"

export const groups = [
  {
    title: "Server",
    items: [
      { title: "Overview", url: "/", icon: LayoutDashboardIcon },
      { title: "Applications", url: "/applications", icon: AppWindowIcon },
      { title: "Status", url: "/status", icon: ActivityIcon },
    ],
  },
  {
    title: "Workspace",
    items: [
      { title: "Projects", url: "/projects", icon: FolderGit2Icon },
      { title: "Git changes", url: "/git", icon: GitCompareArrowsIcon },
      { title: "Screenshots", url: "/screenshots", icon: CameraIcon },
      { title: "Skills sync", url: "/skills-sync", icon: FolderSyncIcon },
    ],
  },
] as const

const themes = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: MonitorIcon },
] as const

function ThemeMenu() {
  const { theme, setTheme } = useTheme()
  const { isMobile, state } = useSidebar()
  const Icon = themes.find((item) => item.value === theme)?.icon ?? MoonIcon
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton tooltip="Appearance" aria-label="Appearance">
          <Icon aria-hidden />
          <span>Appearance</span>
          <ChevronsUpDownIcon aria-hidden className="ml-auto group-data-[collapsible=icon]:hidden" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="min-w-44"
        side={!isMobile && state === "collapsed" ? "right" : "top"}
        align={state === "collapsed" ? "end" : "start"}
      >
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {themes.map(({ value, label, icon: ThemeIcon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <ThemeIcon aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppSidebar() {
  const { setOpenMobile } = useSidebar()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const host = useMachine()
  const close = () => setOpenMobile(false)
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="Code OS" asChild>
              <Link to="/" aria-label="Code OS overview" onClick={close}>
                <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <SquareTerminalIcon aria-hidden />
                </div>
                <div className="grid min-w-0 flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-medium">Code OS</span>
                  <span className="truncate text-xs text-muted-foreground">{host.data?.name || "Server"}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Main">
        {groups.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild tooltip={item.title} isActive={pathname === item.url}>
                      <Link
                        to={item.url}
                        activeOptions={{ exact: true, includeSearch: false }}
                        aria-label={item.title}
                        onClick={close}
                      >
                        <item.icon aria-hidden />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <ThemeMenu />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Settings" isActive={pathname === "/settings"}>
              <Link to="/settings" aria-label="Settings" onClick={close}>
                <SettingsIcon aria-hidden />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-label="Collapse or expand sidebar" title="Toggle sidebar" />
    </Sidebar>
  )
}
