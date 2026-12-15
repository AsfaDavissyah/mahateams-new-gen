"use client";

import { useState } from "react";
import { Lock, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { getSecurityPinError } from "@/lib/auth/security-pin";
import { cn } from "@/lib/infra/utils";
import { updateUserPinAction } from "../actions";

/** Card for managing a member's 6-digit QR attendance security PIN. */
export function SecurityPinCard({ isPinSet }: { isPinSet?: boolean }) {
  const [pinLoading, setPinLoading] = useState(false);

  async function handlePinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newPin = String(formData.get("newPin") ?? "");
    const confirmNewPin = String(formData.get("confirmNewPin") ?? "");
    const pinError = getSecurityPinError(newPin);

    if (pinError) return void toast.error(pinError);
    if (newPin !== confirmNewPin) return void toast.error("PIN confirmation does not match.");

    setPinLoading(true);
    try {
      const result = await updateUserPinAction(formData);
      if (!result.success) {
        toast.error(result.error ?? "Failed to update PIN.");
      } else {
        toast.success("Security PIN updated successfully!");
        (event.target as HTMLFormElement).reset();
      }
    } catch {
      toast.error("Failed to update PIN.");
    } finally {
      setPinLoading(false);
    }
  }

  return (
    <Card
      id="section-security"
      className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-none rounded-2xl overflow-hidden scroll-mt-28"
    >
      <CardHeader className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
              <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
              QR Attendance Security PIN
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Set a private 6-digit PIN for QR sign-in when no account session is active.
            </CardDescription>
          </div>
          <span
            className={cn(
              "text-xs px-3 py-1 rounded-full font-bold border self-start sm:self-auto",
              isPinSet
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                : "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300",
            )}
          >
            {isPinSet ? "Personal PIN Active" : "PIN Setup Required"}
          </span>
        </div>
      </CardHeader>

      <form onSubmit={handlePinSubmit}>
        <CardContent className="pt-6 space-y-6">
          <div id="field-qr-pin" className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full scroll-mt-28">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pin-current-verification" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Current Password or PIN
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                <Input id="pin-current-verification" name="currentVerification" type="password" placeholder="Current password or PIN" className="pl-9 text-sm" required />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pin-new" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">New 6-Digit PIN</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                <Input
                  id="pin-new"
                  name="newPin"
                  type="password"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="Enter 6-digit PIN"
                  title="Use 6 digits without repeated or sequential patterns."
                  className="pl-9 text-sm"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pin-confirm" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Confirm New PIN</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                <Input id="pin-confirm" name="confirmNewPin" type="password" maxLength={6} pattern="[0-9]{6}" placeholder="Re-enter 6-digit PIN" className="pl-9 text-sm" required />
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/30 px-6 py-4 flex justify-end">
          <SubmitButton pending={pinLoading} className="w-full sm:w-auto font-semibold cursor-pointer">
            <Save className="mr-2 size-4" />
            Save New Security PIN
          </SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
