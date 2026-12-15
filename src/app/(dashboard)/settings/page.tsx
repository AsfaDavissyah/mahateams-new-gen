import { requireUser } from "@/lib/auth/auth";
import { getStudioSettings } from "@/data/settings";
import { WorkdaySettingsClient } from "./_components/workday-settings-client";
import { ProfileSettingsClient } from "./_components/profile-settings-client";
import { HelpDialogsSettingsClient } from "./_components/help-dialogs-settings-client";
import { BackgroundSettingsCard } from "./_components/background-settings-card";
import { getHelpRules } from "@/lib/signals/default-help-rules";
import { SettingsTocLayout } from "./_components/settings-toc-layout";
import { PageHeader } from "@/components/shared/page-header";

export default async function SettingsPage() {
  const user = await requireUser();
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  const studios = isSuperAdmin ? await getStudioSettings() : [];

  const helpRules = isSuperAdmin ? await getHelpRules() : null;

  return (
    <>
      <PageHeader badge="Settings" title="Settings" description="Manage your profile, security PIN, studio configuration, and background appearance on one page." />
      <SettingsTocLayout isSuperAdmin={isSuperAdmin}>
        <ProfileSettingsClient initialUser={user} />
        {isSuperAdmin && <WorkdaySettingsClient studios={studios} />}
        {isSuperAdmin && helpRules && <HelpDialogsSettingsClient initialRules={helpRules} />}
        <BackgroundSettingsCard />
      </SettingsTocLayout>
    </>
  );
}
