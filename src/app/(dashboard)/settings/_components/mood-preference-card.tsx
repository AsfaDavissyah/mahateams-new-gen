"use client";

import { useState } from "react";
import { Save, Smile } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { MOODS } from "@/lib/signals/moods";
import { cn } from "@/lib/infra/utils";
import { updateMoodAction } from "../actions";

/** Card for updating daily mood and optional mood note (non-Super-Admin users). */
export function MoodPreferenceCard({
  initialMood,
  initialMoodNote,
}: {
  initialMood: string;
  initialMoodNote: string | null;
}) {
  const [moodLoading, setMoodLoading] = useState(false);
  const [selectedMood, setSelectedMood] = useState(initialMood || "NEUTRAL");

  async function handleMoodSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMoodLoading(true);
    const formData = new FormData(event.currentTarget);
    try {
      await updateMoodAction(formData);
      toast.success("Daily mood updated successfully.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update mood.");
    } finally {
      setMoodLoading(false);
    }
  }

  return (
    <Card
      id="section-mood"
      className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 shadow-none rounded-2xl overflow-hidden scroll-mt-28"
    >
      <CardHeader className="border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
          <Smile className="size-5 text-indigo-600 dark:text-indigo-400" />
          Daily Mood Status
        </CardTitle>
        <CardDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Share how you are feeling today with your team members and mentors.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleMoodSubmit}>
        <CardContent className="pt-6 space-y-6">
          <div className="flex flex-col gap-4 max-w-xl">
            <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/40 dark:bg-zinc-950/20">
              <Label className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Your Mood Today</Label>
              <input type="hidden" name="currentMood" value={selectedMood} />
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {MOODS.map((m) => {
                  const isSelected = selectedMood === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setSelectedMood(m.key)}
                      className={cn(
                        "flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                        isSelected
                          ? `${m.bgColor} ${m.borderColor} ring-2 ring-indigo-500 scale-[1.03] shadow-xs`
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900/60",
                      )}
                    >
                      <span className="text-2xl mb-1">{m.emoji}</span>
                      <span className="text-[10px] font-bold text-zinc-900 dark:text-zinc-100">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-mood-note" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Mood Note</Label>
              <Input
                id="profile-mood-note"
                name="moodNote"
                placeholder="Write a brief description of what you are feeling or working on..."
                defaultValue={initialMoodNote ?? ""}
                className="text-sm"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-900/30 px-6 py-4 flex justify-end">
          <SubmitButton pending={moodLoading} className="w-full sm:w-auto font-semibold cursor-pointer">
            <Save className="mr-2 size-4" />
            Save Daily Mood
          </SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
