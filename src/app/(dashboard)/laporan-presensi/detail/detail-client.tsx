"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MetricType } from "./page";
import {
  METRIC_CONFIG,
  exportDetailCsv,
  type DetailStatisticProps,
} from "./_components/detail-config";
import { DetailMetricGrid } from "./_components/detail-metric-grid";
import { DetailFilterControls } from "./_components/detail-filter-controls";
import { DetailUsersTable } from "./_components/detail-users-table";
import { DetailRecordsTable } from "./_components/detail-records-table";

export function DetailStatisticClient({
  currentUser,
  metric,
  rangeFrom,
  rangeTo,
  selectedStudio,
  memberStatus,
  searchQuery,
  studios,
  summary,
  attendanceRecords,
  minusWorkdayUsers,
}: DetailStatisticProps) {
  const router = useRouter();
  const isSuperAdmin = currentUser.role === "SUPER_ADMIN";
  const [inputSearch, setInputSearch] = useState(searchQuery);

  const activeConfig = METRIC_CONFIG[metric] || METRIC_CONFIG.TOTAL;
  const ActiveIcon = activeConfig.icon;
  const currentStudioObj = studios.find((s) => s.id === selectedStudio);
  const studioLabel =
    selectedStudio === "all"
      ? "All Studios"
      : currentStudioObj?.name || currentUser.defaultStudioName || "Admin Studio";

  const updateParams = useCallback(
    (newParams: Partial<{
      metric: MetricType;
      from: string;
      to: string;
      studio: string;
      memberStatus: string;
      q: string;
    }>) => {
      const p = new URLSearchParams();
      p.set("metric", newParams.metric ?? metric);
      p.set("from", newParams.from ?? rangeFrom);
      p.set("to", newParams.to ?? rangeTo);
      p.set("studio", newParams.studio ?? selectedStudio);
      p.set("memberStatus", newParams.memberStatus ?? memberStatus);
      const qVal = newParams.q !== undefined ? newParams.q : searchQuery;
      if (qVal) p.set("q", qVal);

      router.push(`/laporan-presensi/detail?${p.toString()}`);
    },
    [memberStatus, metric, router, searchQuery, selectedStudio, rangeFrom, rangeTo],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputSearch !== searchQuery) {
        updateParams({ q: inputSearch });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [inputSearch, searchQuery, updateParams]);

  const dashboardBackUrl = isSuperAdmin ? "/super-admin" : "/admin";

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          aside, header, form, button, .no-print, nav {
            display: none !important;
          }
          main, div, body {
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .print-full-width {
            width: 100% !important;
            max-width: 100% !important;
          }
        }
      `,
        }}
      />

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2">
            <Link
              href="/laporan-presensi"
              className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 gap-1.5" })}
            >
              <ArrowLeft className="size-4" />
              Back to Report
            </Link>
            <Link
              href={dashboardBackUrl}
              className={buttonVariants({ variant: "ghost", size: "sm", className: "h-9 text-xs text-muted-foreground" })}
            >
              Dashboard
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportDetailCsv({
                  metric,
                  studioLabel,
                  rangeFrom,
                  rangeTo,
                  minusWorkdayUsers,
                  attendanceRecords,
                })
              }
              className="h-9 gap-1.5 text-xs"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-9 gap-1.5 text-xs"
            >
              <Printer className="size-3.5" />
              Print
            </Button>
          </div>
        </div>

        <DetailMetricGrid
          metric={metric}
          summary={summary}
          onSelect={(m) => updateParams({ metric: m })}
        />

        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800 gap-3">
            <div className="flex items-center gap-2.5">
              <ActiveIcon className={`size-5 ${activeConfig.color}`} />
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <span>{activeConfig.label}</span>
                  <Badge variant="outline" className="font-normal text-xs">
                    {metric === "MINUS_WORKDAYS"
                      ? `${minusWorkdayUsers.length} Members`
                      : `${attendanceRecords.length} Records`}
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  {metric === "MINUS_WORKDAYS"
                    ? "List of members with workday debt (< 0)."
                    : `Attendance data for ${rangeFrom} to ${rangeTo} for ${studioLabel}.`}
                </CardDescription>
              </div>
            </div>

            <DetailFilterControls
              metric={metric}
              rangeFrom={rangeFrom}
              rangeTo={rangeTo}
              selectedStudio={selectedStudio}
              defaultStudioName={currentUser.defaultStudioName}
              isSuperAdmin={isSuperAdmin}
              studios={studios}
              memberStatus={memberStatus}
              searchQuery={searchQuery}
              inputSearch={inputSearch}
              onInputSearchChange={setInputSearch}
              onUpdateParams={updateParams}
              onReset={(defaultFrom, defaultTo) =>
                router.push(
                  `/laporan-presensi/detail?metric=${metric}&from=${defaultFrom}&to=${defaultTo}${isSuperAdmin ? "&studio=all" : ""}`,
                )
              }
            />
          </CardHeader>

          <CardContent className="p-0">
            {metric === "MINUS_WORKDAYS" ? (
              <DetailUsersTable users={minusWorkdayUsers} />
            ) : (
              <DetailRecordsTable records={attendanceRecords} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
