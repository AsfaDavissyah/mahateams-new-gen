"use client";

import { useState, useTransition } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/shared/card/section-card";
import { LoadingSpinner } from "@/components/shared/feedback/loading-spinner";
import { quickReviewRequestAction } from "../requests/actions";
import { quickReviewCorrectionAction } from "../corrections/actions";
import { type AdminDashboardData, getErrorMessage } from "./admin-dashboard-types";

export function QuickApprove({
  pendingRequestList = [],
  pendingCorrectionList = [],
}: {
  pendingRequestList?: AdminDashboardData["pendingRequestList"];
  pendingCorrectionList?: AdminDashboardData["pendingCorrectionList"];
}) {
  const [isPending, startTransition] = useTransition();
  const [reviewingRequests, setReviewingRequests] = useState<Record<string, boolean>>({});
  const [reviewingCorrections, setReviewingCorrections] = useState<Record<string, boolean>>({});

  function handleQuickReviewRequest(requestId: string, approve: boolean) {
    setReviewingRequests((prev) => ({ ...prev, [requestId]: true }));
    startTransition(async () => {
      try {
        await quickReviewRequestAction(requestId, approve);
      } catch (err: unknown) {
        alert(getErrorMessage(err, "Failed to process request."));
      } finally {
        setReviewingRequests((prev) => ({ ...prev, [requestId]: false }));
      }
    });
  }

  function handleQuickReviewCorrection(correctionId: string, approve: boolean) {
    setReviewingCorrections((prev) => ({ ...prev, [correctionId]: true }));
    startTransition(async () => {
      try {
        await quickReviewCorrectionAction(correctionId, approve);
      } catch (err: unknown) {
        alert(getErrorMessage(err, "Failed to process correction."));
      } finally {
        setReviewingCorrections((prev) => ({ ...prev, [correctionId]: false }));
      }
    });
  }

  if (pendingRequestList.length === 0 && pendingCorrectionList.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-emerald-50 dark:bg-emerald-950/20 p-2.5 text-emerald-600 mb-3">
          <Check className="size-5" />
        </div>
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">All Clear!</p>
        <p className="text-xs text-zinc-500 mt-0.5">No requests or attendance corrections are waiting for approval.</p>
      </div>
    );
  }

  return (
    <SectionCard
      title="Quick Approvals"
      description="Quickly review member requests and attendance corrections for your studio."
      icon={ShieldCheck}
    >
      <div className="space-y-4">
        {pendingRequestList.length > 0 && (
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Requests and Sick Leave</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingRequestList.map((req) => {
                const isReviewing = reviewingRequests[req.id] || false;
                return (
                  <div key={req.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/50 dark:bg-zinc-900/10 flex flex-col justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{req.user.name}</span>
                        <Badge className="text-[10px] font-semibold">{req.type}</Badge>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-medium">
                        Date: {new Date(req.startDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - {new Date(req.endDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                      </p>
                      <p className="text-zinc-600 dark:text-zinc-400 mt-2 font-normal italic">&ldquo;{req.reason}&rdquo;</p>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-2.5">
                      <Button size="sm" variant="outline" className="h-7 text-[10px] text-red-600 border-red-200 bg-red-50/50 hover:bg-red-50" onClick={() => handleQuickReviewRequest(req.id, false)} disabled={isPending || isReviewing}>
                        {isReviewing ? <LoadingSpinner size={12} /> : <X className="size-3 mr-1" />}
                        Reject
                      </Button>
                      <Button size="sm" variant="default" className="h-7 text-[10px] bg-emerald-600 text-white hover:bg-emerald-700 border-0" onClick={() => handleQuickReviewRequest(req.id, true)} disabled={isPending || isReviewing}>
                        {isReviewing ? <LoadingSpinner size={12} /> : <Check className="size-3 mr-1" />}
                        Approve
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {pendingCorrectionList.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Attendance Corrections</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingCorrectionList.map((corr) => {
                const isReviewing = reviewingCorrections[corr.id] || false;
                return (
                  <div key={corr.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/50 dark:bg-zinc-900/10 flex flex-col justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{corr.requestedBy.name}</span>
                        <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-800 font-semibold">Correction: {corr.newStatus}</Badge>
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-400 mt-2 font-normal italic">&ldquo;{corr.reason}&rdquo;</p>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-2.5">
                      <Button size="sm" variant="outline" className="h-7 text-[10px] text-red-600 border-red-200 bg-red-50/50 hover:bg-red-50" onClick={() => handleQuickReviewCorrection(corr.id, false)} disabled={isPending || isReviewing}>
                        {isReviewing ? <LoadingSpinner size={12} /> : <X className="size-3 mr-1" />}
                        Reject
                      </Button>
                      <Button size="sm" variant="default" className="h-7 text-[10px] bg-emerald-600 text-white hover:bg-emerald-700 border-0" onClick={() => handleQuickReviewCorrection(corr.id, true)} disabled={isPending || isReviewing}>
                        {isReviewing ? <LoadingSpinner size={12} /> : <Check className="size-3 mr-1" />}
                        Approve
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
