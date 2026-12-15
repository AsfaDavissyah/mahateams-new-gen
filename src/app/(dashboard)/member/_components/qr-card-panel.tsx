import Link from "next/link";
import { Brush, FileText, QrCode, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { createPersonalQrCredentialAction } from "@/app/(dashboard)/member/presensi/actions";
import { cn } from "@/lib/infra/utils";

export function MemberAdminNotesCard({ notes }: { notes?: string | null }) {
  if (!notes) return null;
  return (
    <Card className="shadow-none border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/10">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-50">
          <FileText className="size-4 text-blue-600 dark:text-blue-450" />
          Admin / Management Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-line leading-relaxed pb-3">
        {notes}
      </CardContent>
    </Card>
  );
}

export function MemberSidebarExtras({
  picketDay,
  hasQrCredential,
}: {
  picketDay?: string | null;
  hasQrCredential: boolean;
}) {
  return (
    <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2">
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
              <Brush className="size-4 text-amber-600" />
              Picket Schedule
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500">Today&apos;s cleaning duty information.</CardDescription>
          </CardHeader>
          <CardContent className="pb-4 pt-1 text-sm">
            {picketDay && picketDay.trim() !== "" ? (
              <p className="text-zinc-750 dark:text-zinc-355">
                Your cleaning duty is on <span className="font-semibold text-amber-750 dark:text-amber-400">{picketDay}</span>.
              </p>
            ) : (
              <p className="text-zinc-500 dark:text-zinc-400">You are not assigned to picket duty today.</p>
            )}
          </CardContent>
        </Card>

        {hasQrCredential ? (
          <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm animate-in fade-in duration-200 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-405">
              <div className="flex size-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                <QrCode className="size-4 text-zinc-500" />
              </div>
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">Your active QR Card is ready.</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Use this card for WFO check-in and check-out.</p>
              </div>
            </div>
            <Link href="/member/qr-card" prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 text-xs flex items-center gap-1.5 cursor-pointer font-sans")}>
              <QrCode className="size-3.5" />
              View My Card
            </Link>
          </div>
        ) : (
          <Card className="shadow-none border-dashed border-2 border-zinc-200 dark:border-zinc-800">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-zinc-900 dark:text-zinc-50 text-base">
                <QrCode className="size-5 text-zinc-750 dark:text-zinc-400 animate-pulse" />
                Setup Your QR Card
              </CardTitle>
              <CardDescription className="text-zinc-550 dark:text-zinc-450 text-xs">
                Activate your QR Card once to check in at the studio.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <form action={createPersonalQrCredentialAction}>
                <SubmitButton size="sm" icon={<ShieldCheck className="size-4" />} loadingText="Activating..." className="w-full sm:w-auto bg-zinc-950 text-white hover:bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold cursor-pointer">
                  Activate QR Card
                </SubmitButton>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
  );
}
