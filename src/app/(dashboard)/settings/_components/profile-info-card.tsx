"use client";

import { useState } from "react";
import { Calendar, Home, KeyRound, Mail, Phone, Save, ShieldAlert, User } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { updateProfileAction } from "../actions";

export type UserProfile = {
  name: string;
  email: string;
  username: string | null;
  role?: string;
  birthDate: Date | null;
  phoneNumber: string | null;
  address: string | null;
  currentMood: string;
  moodNote: string | null;
  isPinSet?: boolean;
};

/** Card for updating personal profile details and account password. */
export function ProfileInfoCard({ initialUser }: { initialUser: UserProfile }) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const formData = new FormData(event.currentTarget);

    try {
      const result = await updateProfileAction(formData);
      if (!result.success) {
        toast.error(result.error ?? "Failed to update profile.");
      } else {
        toast.success("Your profile was updated successfully!");
        const form = event.target as HTMLFormElement;
        const newPwd = form.elements.namedItem("newPassword") as HTMLInputElement | null;
        const confirmPwd = form.elements.namedItem("confirmNewPassword") as HTMLInputElement | null;
        if (newPwd) newPwd.value = "";
        if (confirmPwd) confirmPwd.value = "";
      }
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card
      id="section-profile"
      className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-none rounded-2xl overflow-hidden scroll-mt-28"
    >
      <CardHeader className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
          <User className="size-5 text-blue-600 dark:text-blue-400" />
          My Profile & Account Details
        </CardTitle>
        <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Update your personal details, contact information, and Kolega account password.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="pt-6 space-y-6">
          <div className="flex flex-col gap-6 w-full">
            <div id="field-personal-info" className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-28">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-name" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-name" name="name" defaultValue={initialUser.name} className="pl-9 text-sm" placeholder="Full Name" required />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-email" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-email" name="email" type="email" defaultValue={initialUser.email} className="pl-9 text-sm" placeholder="email@kolega.com" required />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-username" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Username</Label>
                <div className="relative">
                  <ShieldAlert className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-username" name="username" defaultValue={initialUser.username ?? ""} className="pl-9 text-sm" placeholder="username (optional)" />
                </div>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Use lowercase letters, numbers, periods, or underscores.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-phone" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-phone" name="phoneNumber" type="tel" placeholder="e.g. 08123456789" defaultValue={initialUser.phoneNumber ?? ""} className="pl-9 text-sm" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-birthdate" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Birth Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input
                    id="profile-birthdate"
                    name="birthDate"
                    type="date"
                    defaultValue={initialUser.birthDate ? new Date(initialUser.birthDate).toISOString().split("T")[0] : ""}
                    className="pl-9 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="profile-address" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Residential Address</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 size-4 text-zinc-400" />
                  <Textarea
                    id="profile-address"
                    name="address"
                    placeholder="Current residential address"
                    defaultValue={initialUser.address ?? ""}
                    className="pl-9 pt-2.5 text-sm min-h-[70px]"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-zinc-100 dark:bg-zinc-800/80 my-1" />

            <div id="field-password" className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-28">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-new-password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">New Password</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-new-password" name="newPassword" type="password" placeholder="Leave blank to keep current password" className="pl-9 text-sm" minLength={6} />
                </div>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Minimum 6 characters.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-confirm-password" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Confirm New Password</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
                  <Input id="profile-confirm-password" name="confirmNewPassword" type="password" className="pl-9 text-sm" placeholder="Re-type your new password" />
                </div>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/30 px-6 py-4 flex justify-end">
          <SubmitButton pending={loading} className="w-full sm:w-auto font-semibold cursor-pointer">
            <Save className="mr-2 size-4" />
            Save Profile Changes
          </SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
