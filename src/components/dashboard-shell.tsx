import React from "react";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { NotificationBellClient } from "@/app/(dashboard)/notifications/notification-bell-client";
import { ThemeToggle } from "@/components/theme-toggle";
import { BackgroundCustomizerDropdown } from "@/components/background-customizer-dropdown";
import { DashboardInset } from "@/components/dashboard-inset";
import { DashboardHeader } from "@/components/dashboard-header";
import { DashboardShellWrapper } from "@/components/dashboard-shell-wrapper";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/app-sidebar";
import { DashboardBreadcrumbs } from "@/components/dashboard-breadcrumbs";

type DashboardUser = {
  id: string;
  name: string;
  email: string;
  role: keyof typeof ROLE_LABEL;
  defaultStudioId?: string | null;
  currentMood?: string;
  moodNote?: string | null;
  defaultStudio?: {
    name: string;
  } | null;
};



export async function DashboardShell({
  user,
  badge,
  title,
  description,
  children,
}: {
  user: DashboardUser;
  badge: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  // Fetch unread notifications for bell
  const [unreadNotificationsList, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.notification.count({
      where: { userId: user.id, readAt: null },
    }),
  ]);

  const unreadNotifications = unreadNotificationsList.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <DashboardShellWrapper defaultOpen={user.role === "SUPER_ADMIN"}>
      <AppSidebar user={user} />
      <DashboardInset>
        {/* Navbar */}
        <DashboardHeader>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4 self-center bg-zinc-200 dark:bg-zinc-800" />

            <DashboardBreadcrumbs />
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <ThemeToggle />
            <BackgroundCustomizerDropdown />
            <NotificationBellClient
              initialNotifications={unreadNotifications}
              initialUnreadCount={unreadCount}
            />
          </div>
        </DashboardHeader>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 w-full max-w-full p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1440px] min-w-0">
            {/* Page Header */}
            <div className="mb-6">
              <Badge variant="outline" className="mb-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800">
                {badge}
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                {description}
              </p>
            </div>

            {/* Child content page */}
            {children}
          </div>
        </div>
      </DashboardInset>
    </DashboardShellWrapper>
  );
}
