import type { ComponentType } from "react";
import {
  Archive,
  BriefcaseBusiness,
  BrushCleaning,
  CalendarClock,
  Clipboard,
  ClipboardCheck,
  FileWarning,
  History,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Settings,
  Smile,
  UserRound,
} from "lucide-react";
import { ROLE_LABEL } from "@/lib/auth/roles";

export type SidebarUser = {
  id: string;
  name: string;
  email: string;
  role: keyof typeof ROLE_LABEL;
  currentMood?: string;
  moodNote?: string | null;
  defaultStudio?: {
    name: string;
  } | null;
};

export type SubMenuItem = {
  label: string;
  href: string;
};

export type MenuItem = {
  label: string;
  href?: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string;
  children?: SubMenuItem[];
};

export type MenuGroup = {
  label: string;
  items: MenuItem[];
};

function getPrimaryDashboard(role: SidebarUser["role"]) {
  if (role === "SUPER_ADMIN") return "/super-admin";
  if (role === "ADMIN") return "/admin";
  return "/member";
}

const APPROVALS_MENU_ITEM: MenuItem = {
  label: "Approvals",
  icon: MessageSquare,
  children: [
    { label: "Approval Permission", href: "/admin/requests" },
    { label: "Approval Correction", href: "/admin/corrections" },
  ],
};

export function getMenuGroups(role: SidebarUser["role"]): MenuGroup[] {
  const main: MenuItem[] = [
    { label: "Dashboard", href: getPrimaryDashboard(role), icon: LayoutGrid },
    { label: "Team Mood", href: "/member/team", icon: Smile },
  ];

  if (role === "SUPER_ADMIN") {
    return [
      { label: "Main", items: main },
      {
        label: "Management",
        items: [
          { label: "User", href: "/roles", icon: UserRound },
          { label: "Studio", href: "/super-admin/studios", icon: MapPin },
          { label: "Placement", href: "/super-admin/placements", icon: BriefcaseBusiness },
          { label: "WFO/WFH", href: "/schedules", icon: CalendarClock },
          { label: "Calendar", href: "/calendar", icon: CalendarClock },
          { label: "Picket Schedule", href: "/piket", icon: BrushCleaning },
          { label: "Payslip", href: "/super-admin/payslips", icon: ClipboardCheck },
        ],
      },
      {
        label: "Monitoring",
        items: [
          { label: "Attendance", href: "/laporan-presensi", icon: Clipboard },
          APPROVALS_MENU_ITEM,
          { label: "Audit Trail", href: "/super-admin/audit-logs", icon: FileWarning },
          { label: "Archived Accounts", href: "/super-admin/archived-accounts", icon: Archive },
          { label: "Settings", href: "/settings", icon: Settings },
        ],
      },
    ];
  }

  if (role === "ADMIN") {
    return [
      { label: "Main", items: main },
      {
        label: "My Attendance",
        items: [
          { label: "History", href: "/member/presensi/riwayat", icon: History },
          { label: "Submit Request", href: "/member/requests", icon: MessageSquare },
          { label: "Attendance Correction", href: "/member/corrections", icon: ClipboardCheck },
          { label: "Work Journal", href: "/member/laporan-wfh", icon: Clipboard },
          { label: "Payslip", href: "/member/payslips", icon: ClipboardCheck },
        ],
      },
      {
        label: "Operations",
        items: [
          { label: "Studio Users", href: "/roles", icon: UserRound },
          { label: "Team Schedule", href: "/schedules", icon: CalendarClock },
          { label: "Attendance Report", href: "/laporan-presensi", icon: Clipboard },
          APPROVALS_MENU_ITEM,
          { label: "Picket", href: "/piket", icon: BrushCleaning },
        ],
      },
    ];
  }

  return [
    { label: "Main", items: main },
    {
      label: "Attendance",
      items: [
        { label: "History", href: "/member/presensi/riwayat", icon: History },
        { label: "Requests", href: "/member/requests", icon: MessageSquare },
        { label: "Attendance Correction", href: "/member/corrections", icon: ClipboardCheck },
        { label: "Picket Schedule", href: "/piket", icon: BrushCleaning },
        { label: "Work Journal", href: "/member/laporan-wfh", icon: Clipboard },
        { label: "Payslip", href: "/member/payslips", icon: ClipboardCheck },
      ],
    },
  ];
}
