"use client";

import { useState } from "react";
import { BookOpen, Info, Save } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { updateHelpRulesAction } from "./actions";
import { HelpRulesSection, type HelpRules } from "./_components/help-rules-section";

export function HelpDialogsSettingsClient({ initialRules }: { initialRules: HelpRules }) {
  const [rules, setRules] = useState<HelpRules>(initialRules);
  const [loading, setLoading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateHelpRulesAction(rules);
      toast.success("Help popup dialog rules updated successfully!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update rules.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = <K extends keyof HelpRules>(key: K, val: HelpRules[K]) => {
    setRules((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <Card
      id="section-help-rules"
      className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-none rounded-2xl overflow-hidden scroll-mt-28"
    >
      <CardHeader className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
          <BookOpen className="size-5 text-blue-600 dark:text-blue-400" />
          Help Rules Popups &amp; Security Limits Configuration
        </CardTitle>
        <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Configure help popup rich text content, attendance correction window, and QR PIN rate-limiting security rules.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSave}>
        <CardContent className="pt-6 space-y-6">
          <div className="rounded-xl bg-blue-50/50 dark:bg-blue-950/10 border border-blue-200 dark:border-blue-900/50 p-4 text-xs leading-relaxed text-blue-800 dark:text-blue-300 flex gap-2.5 items-start">
            <Info className="size-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <p className="font-semibold">Rich Text Editor &amp; Security Limits Enabled</p>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                Use the toolbar to format rules with headings, bold, italic, underline, bullets, or numbers. You can also adjust the max attendance correction window and QR PIN rate-limiting attempts.
              </p>
            </div>
          </div>

          <HelpRulesSection rules={rules} onChange={handleChange} />
        </CardContent>

        <CardFooter className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/30 px-6 py-4 flex justify-end">
          <SubmitButton pending={loading} className="w-full sm:w-auto font-semibold">
            <Save className="size-4 mr-2" />
            Save Help Dialog Rules
          </SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
