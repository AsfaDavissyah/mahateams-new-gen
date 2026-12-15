export function buildDefaultWfoRules(policy?: {
  checkInTime?: string;
  checkOutTime?: string;
  graceMinutes?: number;
  alphaCutoffTime?: string;
} | null): string {
  const checkIn = policy?.checkInTime ?? "08:00";
  const grace = policy?.graceMinutes ?? 10;
  const alphaCutoff = policy?.alphaCutoffTime ?? "12:00";
  const checkOut = policy?.checkOutTime ?? "16:00";

  // Calculate late tolerance threshold
  const [inH, inM] = checkIn.split(":").map(Number);
  const totalInMin = (inH || 0) * 60 + (inM || 0);
  const totalGraceMin = totalInMin + grace;
  const graceH = Math.floor(totalGraceMin / 60) % 24;
  const graceM = totalGraceMin % 60;
  const graceTimeStr = `${String(graceH).padStart(2, "0")}:${String(graceM).padStart(2, "0")}`;

  // Calculate work hours
  const [outH, outM] = checkOut.split(":").map(Number);
  const totalOutMin = (outH || 0) * 60 + (outM || 0);
  const durationHours = Math.max(1, Math.round((totalOutMin - totalInMin) / 60)) || 8;

  return `<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">1. Late Limit</h4>
  <p class="mt-0.5">Regular check-in is at <b>${checkIn}</b> with a grace period of <b>${grace} minutes</b> (${graceTimeStr}). Checking in after this will be marked as Late.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">2. Absent (Alpha) Threshold</h4>
  <p class="mt-0.5">Employees who have not checked in by <b>${alphaCutoff}</b> will automatically be marked as Absent (Alpha) for that day.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">3. Early Check-out Lock</h4>
  <p class="mt-0.5">The check-out button is locked until the minimum work duration (${durationHours} hours from check-in) is met to prevent premature checkout.</p>
</div>
<div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/50 p-2.5 border border-zinc-100 dark:border-zinc-800/80">
  <h4 class="font-bold text-orange-700 dark:text-orange-400">Personal Matters & Early Checkout</h4>
  <p class="mt-0.5 text-zinc-600 dark:text-zinc-400">If you must leave early for urgent personal matters, you must compensate for the missing hours. The remaining minutes will be added to your time debt balance (Late Owed) to be replaced on another day.</p>
</div>`;
}

export const DEFAULT_RULES_WFO = buildDefaultWfoRules(null);

export const DEFAULT_RULES_LEAVE_SICK = `<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">1. Sick Leave (SICK)</h4>
  <p class="mt-0.5">Must be submitted on the day of the absence (Today / H-0) with a supporting document. An approved sick request does not create workday debt.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">2. Annual Leave (LEAVE) & Others</h4>
  <p class="mt-0.5">Must be submitted at least <b>1 day in advance (H-1)</b>. Interns are not eligible for annual leave balance.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">3. Work From Home (WFH)</h4>
  <p class="mt-0.5">Only applicable to Team members (Interns are not allowed to WFH) and requires Super Admin approval.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">4. Official Dispensation (DISPENSATION)</h4>
  <p class="mt-0.5">Used for official company assignments, external client visits, or official duties outside the studio. Can be submitted on the same day (H-0) or in advance, and does not deduct annual leave balance.</p>
</div>
<div class="rounded-lg bg-zinc-50 dark:bg-zinc-900/50 p-2.5 border border-zinc-100 dark:border-zinc-800/80">
  <h4 class="font-bold text-blue-700 dark:text-blue-400">Sick Mid-Work (Early Leave)</h4>
  <p class="mt-0.5 text-zinc-600 dark:text-zinc-400">If you check in and subsequently fall ill during the workday, you may go home without needing to compensate for the remaining hours (considered a full work day). If you remain unwell the next day, you must submit a formal sick request via this form.</p>
</div>`;

export const DEFAULT_RULES_CORRECTION = `<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">1. Correction Date Range</h4>
  <p class="mt-0.5">Attendance corrections are allowed for dates ranging from <b>Today (H-0) up to 14 days ago</b>. Dates outside the 14-day range cannot be selected.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">2. Estimated Check-in/out Time</h4>
  <p class="mt-0.5">If correcting your status to physical presence (On Time or Late), you must provide the proposed check-in time (and check-out time for past days) so the system can calculate late minutes accurately.</p>
</div>`;

export const DEFAULT_RULES_WFH_PLAN = `<p>Every time you Check-in for WFH (Work From Home) in the morning, you must fill in a written work plan containing the tasks you plan to complete today.</p>
<p class="text-[10px] text-zinc-500">This requirement must be met for WFH attendance to be considered valid and approved by management.</p>`;

export const DEFAULT_RULES_WFH_REPORT = `<p>Every time you Check-out for WFH (Work From Home) in the afternoon, you must fill in a written report of the results you have achieved today.</p>
<p class="text-[10px] text-zinc-500">This requirement must be met for WFH attendance to be considered valid and approved by management.</p>`;

export const DEFAULT_MAX_CORRECTION_DAYS = 14;
export const DEFAULT_QR_PIN_MAX_ATTEMPTS = 10;
export const DEFAULT_QR_PIN_WINDOW_MINUTES = 15;

export async function getMaxCorrectionDays(): Promise<number> {
  const { unstable_cache } = await import("next/cache");
  const { CACHE_TAGS } = await import("@/lib/infra/cache-tags");

  return unstable_cache(
    async () => {
      const { prisma } = await import("@/lib/infra/prisma");
      const setting = await prisma.systemSetting.findUnique({
        where: { key: "max_correction_days" },
      });

      if (setting && setting.value) {
        const parsed = parseInt(setting.value, 10);
        if (!isNaN(parsed) && parsed >= 0) {
          return parsed;
        }
      }

      return DEFAULT_MAX_CORRECTION_DAYS;
    },
    ["system-setting-max-correction-days"],
    { tags: [CACHE_TAGS.systemSettings], revalidate: 3600 }
  )();
}

export async function getQrPinConfig(): Promise<{ maxAttempts: number; windowMinutes: number }> {
  const { unstable_cache } = await import("next/cache");
  const { CACHE_TAGS } = await import("@/lib/infra/cache-tags");

  return unstable_cache(
    async () => {
      const { prisma } = await import("@/lib/infra/prisma");
      const [attemptsSetting, windowSetting] = await Promise.all([
        prisma.systemSetting.findUnique({ where: { key: "qr_pin_max_attempts" } }),
        prisma.systemSetting.findUnique({ where: { key: "qr_pin_window_minutes" } }),
      ]);

      let maxAttempts = DEFAULT_QR_PIN_MAX_ATTEMPTS;
      if (attemptsSetting?.value) {
        const parsed = parseInt(attemptsSetting.value, 10);
        if (!isNaN(parsed)) {
          maxAttempts = Math.min(Math.max(parsed, 3), 20);
        }
      }

      let windowMinutes = DEFAULT_QR_PIN_WINDOW_MINUTES;
      if (windowSetting?.value) {
        const parsed = parseInt(windowSetting.value, 10);
        if (!isNaN(parsed)) {
          windowMinutes = Math.min(Math.max(parsed, 5), 60);
        }
      }

      return { maxAttempts, windowMinutes };
    },
    ["system-setting-qr-pin-config"],
    { tags: [CACHE_TAGS.systemSettings], revalidate: 3600 }
  )();
}

export async function getHelpRules(studioId?: string | null) {
  const { unstable_cache } = await import("next/cache");
  const { CACHE_TAGS } = await import("@/lib/infra/cache-tags");
  const scopeKey = studioId ?? "__all__";

  return unstable_cache(
    async () => {
      const { prisma } = await import("@/lib/infra/prisma");
      const [settings, activePolicy] = await Promise.all([
        prisma.systemSetting.findMany(),
        prisma.attendancePolicy.findFirst({
          where: {
            isActive: true,
            ...(studioId ? { studioId } : {}),
          },
          orderBy: {
            createdAt: "desc",
          },
          select: {
            checkInTime: true,
            checkOutTime: true,
            graceMinutes: true,
            alphaCutoffTime: true,
          },
        }),
      ]);

      const settingsMap = new Map(settings.map((s) => [s.key, s.value]));
      const parsedCorr = parseInt(settingsMap.get("max_correction_days") ?? "", 10);
      const maxCorrectionDays = !isNaN(parsedCorr) && parsedCorr >= 0 ? parsedCorr : DEFAULT_MAX_CORRECTION_DAYS;
      const parsedAttempts = parseInt(settingsMap.get("qr_pin_max_attempts") ?? "", 10);
      const parsedWindow = parseInt(settingsMap.get("qr_pin_window_minutes") ?? "", 10);
      const qrPinConfig = {
        maxAttempts: !isNaN(parsedAttempts) ? Math.min(Math.max(parsedAttempts, 3), 20) : DEFAULT_QR_PIN_MAX_ATTEMPTS,
        windowMinutes: !isNaN(parsedWindow) ? Math.min(Math.max(parsedWindow, 5), 60) : DEFAULT_QR_PIN_WINDOW_MINUTES,
      };

      const defaultWfoRules = buildDefaultWfoRules(activePolicy);

      const rules = {
        rules_wfo: defaultWfoRules,
        rules_leave_sick: DEFAULT_RULES_LEAVE_SICK,
        rules_correction: `<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">1. Correction Date Range</h4>
  <p class="mt-0.5">Attendance corrections are allowed for dates ranging from <b>Today (H-0) up to ${maxCorrectionDays} days ago</b>. Dates outside the ${maxCorrectionDays}-day range cannot be selected.</p>
</div>
<div>
  <h4 class="font-bold text-zinc-900 dark:text-zinc-200">2. Estimated Check-in/out Time</h4>
  <p class="mt-0.5">If correcting your status to physical presence (On Time or Late), you must provide the proposed check-in time (and check-out time for past days) so the system can calculate late minutes accurately.</p>
</div>`,
        rules_wfh_plan: DEFAULT_RULES_WFH_PLAN,
        rules_wfh_report: DEFAULT_RULES_WFH_REPORT,
        max_correction_days: maxCorrectionDays,
        qr_pin_max_attempts: qrPinConfig.maxAttempts,
        qr_pin_window_minutes: qrPinConfig.windowMinutes,
      };

      settings.forEach((s: { key: string; value: string }) => {
        if (s.key === "rules_wfo" && s.value) rules.rules_wfo = s.value;
        if (s.key === "rules_leave_sick" && s.value) rules.rules_leave_sick = s.value;
        if (s.key === "rules_correction" && s.value) rules.rules_correction = s.value;
        if (s.key === "rules_wfh_plan" && s.value) rules.rules_wfh_plan = s.value;
        if (s.key === "rules_wfh_report" && s.value) rules.rules_wfh_report = s.value;
      });

      return rules;
    },
    ["help-rules", scopeKey],
    { tags: [CACHE_TAGS.systemSettings, CACHE_TAGS.workdayRules], revalidate: 3600 }
  )();
}
