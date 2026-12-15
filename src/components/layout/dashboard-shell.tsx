import React from "react";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { getUnreadNotifications } from "@/data/notifications";
import { NotificationBellClient } from "@/app/(dashboard)/notifications/notification-bell-client";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { BackgroundCustomizerDropdown } from "@/components/providers/background-customizer-dropdown";
import { DashboardInset } from "@/components/layout/dashboard-inset";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DashboardShellWrapper } from "@/components/layout/dashboard-shell-wrapper";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { DashboardBreadcrumbs } from "@/components/layout/dashboard-breadcrumbs";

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
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  // Fetch unread notifications for bell
  const { unreadNotifications, unreadCount } = await getUnreadNotifications(
    user.id
  );

  return (
    <DashboardShellWrapper defaultOpen={user.role === "SUPER_ADMIN"}>
      <AppSidebar user={user} />
      <DashboardInset>
        {/* Navbar */}
        <DashboardHeader>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4 self-center" />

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
            {children}
          </div>
        </div>
      </DashboardInset>
    </DashboardShellWrapper>
  );
}
