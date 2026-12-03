import { requireUser } from "@/lib/auth";
import { getStudioSettings } from "@/data/settings";
import { WorkdaySettingsClient } from "./workday-settings-client";
import { ProfileSettingsClient } from "./profile-settings-client";
import { HelpDialogsSettingsClient } from "./help-dialogs-settings-client";
import { BackgroundSettingsCard } from "./background-settings-card";
import { getHelpRules } from "@/lib/default-help-rules";
import { SettingsTocLayout } from "./settings-toc-layout";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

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
