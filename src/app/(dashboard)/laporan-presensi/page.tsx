import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/feedback/page-skeleton";
import { requireUser } from "@/lib/auth";
import { LaporanPresensiContent } from "./_components/laporan-presensi-content";

export const dynamic = "force-dynamic";

export default async function AttendanceReportPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    fromMonth?: string;
    toMonth?: string;
    month?: string;
    studio?: string;
    status?: string;
  }>;
}) {
  const [currentUser, params] = await Promise.all([requireUser(), searchParams]);

  return (
    <>
      <PageHeader badge="PostgreSQL Data" title="Attendance Report" description="" />
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          aside, header, form, button, .no-print, [data-slot="dialog-portal"] {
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

      <Suspense
        fallback={
          <div className="space-y-4">
            <PageSkeleton variant="cards" rows={4} />
            <PageSkeleton variant="table" rows={6} />
          </div>
        }
      >
        <LaporanPresensiContent
          userRole={currentUser.role}
          defaultStudioId={currentUser.defaultStudioId}
          params={params}
        />
      </Suspense>
    </>
  );
}
