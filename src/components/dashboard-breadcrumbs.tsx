"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const BREADCRUMB_MAP: Record<string, string> = {
  member: "Member",
  admin: "Admin",
  "super-admin": "Super Admin",
  roles: "User",
  schedules: "WFO/WFH",
  calendar: "Calendar",
  piket: "Picket Schedule",
  "laporan-presensi": "Attendance",
  requests: "Requests",
  corrections: "Attendance Corrections",
  "audit-logs": "Audit Trail",
  settings: "Settings",
  presensi: "Attendance",
  riwayat: "History",
  "laporan-wfh": "Work Journal",
};

export function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const pathSegments = pathname.split("/").filter(Boolean);
  const dashboardBase =
    pathSegments[0] === "super-admin"
      ? "super-admin"
      : pathSegments[0] === "admin"
        ? "admin"
        : "member";
  const rootHref = `/${dashboardBase}`;

  const filteredSegments = pathSegments.filter(
    (segment, index) => !(index === 0 && segment === dashboardBase)
  );

  const breadcrumbs = filteredSegments.map((segment, index) => {
    const originalIndex = pathSegments.indexOf(segment);
    const href = "/" + pathSegments.slice(0, originalIndex + 1).join("/");
    const label =
      BREADCRUMB_MAP[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
    const isLast = index === filteredSegments.length - 1;
    return { href, label, isLast };
  });

  const hasSubpages = breadcrumbs.length > 0;

  return (
    <Breadcrumb className="flex items-center">
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          {hasSubpages ? (
            <BreadcrumbLink href={`/${dashboardBase}`}>
              Kolega
            </BreadcrumbLink>
          ) : (
            <BreadcrumbPage>Kolega</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {breadcrumbs.map((item) => (
          <React.Fragment key={item.href}>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              {item.isLast ? (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink href={item.href} className="hidden md:block">
                  {item.label}
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
