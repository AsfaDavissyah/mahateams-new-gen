"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Terminal } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { NavUser } from "@/components/layout/nav-user";
import { getMenuGroups, type SidebarUser } from "@/components/layout/app-sidebar-nav";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: SidebarUser;
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const currentPath = usePathname();
  const groups = getMenuGroups(user.role);
  const { state, setOpen } = useSidebar();
  const isApprovalsRoute =
    currentPath === "/admin/requests" || currentPath.startsWith("/admin/corrections");
  const [approvalsOverride, setApprovalsOverride] = React.useState<{
    path: string;
    open: boolean;
  } | null>(null);
  const approvalsOpen =
    approvalsOverride?.path === currentPath ? approvalsOverride.open : isApprovalsRoute;

  return (
    <Sidebar collapsible={user.role === "SUPER_ADMIN" ? "icon" : "offcanvas"} variant="inset" {...props}>
      <SidebarHeader className="relative overflow-visible">
        {state === "collapsed" ? (
          <div className="relative h-12 w-full flex items-center justify-center overflow-visible">
            <div className="group absolute left-1.5 flex items-center h-10 w-9 hover:w-44 rounded-lg bg-white dark:bg-zinc-950 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:shadow-md hover:z-50 transition-all duration-300 overflow-hidden cursor-pointer p-0.5">
              <div className="flex aspect-square size-8 items-center justify-center shrink-0 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950">
                <Terminal className="size-4" />
              </div>
              <div className="flex flex-col ml-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap justify-center">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">Kolega</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <SidebarMenu>
              <SidebarMenuItem>
                <div className="flex items-center gap-3 px-2 py-3">
                  <div className="flex aspect-square size-9 items-center justify-center rounded-lg bg-zinc-950 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950">
                    <Terminal className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight justify-center">
                    <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">Kolega</span>
                  </div>
                </div>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        )}
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label} className="group-data-[collapsible=icon]:p-2">
            <SidebarGroupLabel className="px-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 group-data-[collapsible=icon]:hidden">
              {group.label}
            </SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const Icon = item.icon;
                if (item.children?.length) {
                  const hasActiveChild = item.children.some((sub) => sub.href === currentPath);
                  return (
                    <Collapsible
                      key={item.label}
                      open={approvalsOpen}
                      onOpenChange={(nextOpen) => {
                        if (state === "collapsed") {
                          setOpen(true);
                          setApprovalsOverride({ path: currentPath, open: true });
                          return;
                        }
                        setApprovalsOverride({ path: currentPath, open: nextOpen });
                      }}
                      className="group/collapsible"
                    >
                      <SidebarMenuItem>
                        <CollapsibleTrigger
                          render={
                            <SidebarMenuButton
                              tooltip={item.label}
                              className={
                                hasActiveChild
                                  ? "font-medium text-zinc-950 dark:text-white group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!"
                                  : "text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!"
                              }
                            />
                          }
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate flex-1 group-data-[collapsible=icon]:hidden">{item.label}</span>
                          <ChevronRight className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[open]/collapsible:rotate-90 group-data-[collapsible=icon]:hidden" />
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.children.map((sub) => {
                              const isSubActive = sub.href === currentPath;
                              return (
                                <SidebarMenuSubItem key={sub.href}>
                                  <SidebarMenuSubButton
                                    isActive={isSubActive}
                                    render={<Link href={sub.href} prefetch={false} />}
                                    className={
                                      isSubActive
                                        ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 font-medium"
                                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                                    }
                                  >
                                    <span>{sub.label}</span>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  );
                }

                const isActive = item.href ? item.href === currentPath : false;
                return (
                  <SidebarMenuItem key={item.label}>
                    {item.href ? (
                      <SidebarMenuButton
                        isActive={isActive}
                        render={<Link href={item.href} prefetch={false} />}
                        tooltip={item.label}
                        className={isActive ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 font-medium group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!" : "text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!"}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate flex-1 group-data-[collapsible=icon]:hidden">{item.label}</span>
                        {item.badge && (
                          <Badge variant="outline" className={"group-data-[collapsible=icon]:hidden " + (isActive ? "border-white/40 dark:border-zinc-800 text-white dark:text-zinc-950 text-[9px] px-1 py-0" : "text-zinc-700 dark:text-zinc-300 text-[9px] px-1 py-0")}>
                            {item.badge}
                          </Badge>
                        )}
                      </SidebarMenuButton>
                    ) : (
                      <SidebarMenuButton disabled tooltip={item.label} className="opacity-55 cursor-not-allowed text-zinc-700 dark:text-zinc-300 flex w-full items-center gap-2 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!">
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate flex-1 group-data-[collapsible=icon]:hidden">{item.label}</span>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
