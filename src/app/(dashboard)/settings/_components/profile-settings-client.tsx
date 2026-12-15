"use client";

import { ProfileInfoCard, type UserProfile } from "./profile-info-card";
import { SecurityPinCard } from "./security-pin-card";
import { MoodPreferenceCard } from "./mood-preference-card";

type Props = {
  initialUser: UserProfile;
};

export function ProfileSettingsClient({ initialUser }: Props) {
  return (
    <div className="flex flex-col gap-8 w-full">
      <ProfileInfoCard initialUser={initialUser} />
      <SecurityPinCard isPinSet={initialUser.isPinSet} />
      {initialUser.role !== "SUPER_ADMIN" && (
        <MoodPreferenceCard initialMood={initialUser.currentMood} initialMoodNote={initialUser.moodNote} />
      )}
    </div>
  );
}
