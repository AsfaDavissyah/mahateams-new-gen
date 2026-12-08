"use client";

import { Calendar, CheckCircle, Clock3, FileText, HelpCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

export type HelpRules = {
  rules_wfo: string;
  rules_leave_sick: string;
  rules_correction: string;
  rules_wfh_plan: string;
  rules_wfh_report: string;
  max_correction_days?: number;
  qr_pin_max_attempts?: number;
  qr_pin_window_minutes?: number;
};

type RichRuleKey =
  | "rules_wfo"
  | "rules_leave_sick"
  | "rules_correction"
  | "rules_wfh_plan"
  | "rules_wfh_report";

const RULE_SECTIONS: Array<{
  id?: string;
  key: RichRuleKey;
  title: string;
  previewLabel: string;
  placeholder: string;
  minHeight: string;
  icon: React.ReactNode;
}> = [
  {
    id: "sub-wfo-rules",
    key: "rules_wfo",
    title: "WFO Check-in & Check-out Rules",
    previewLabel: "Live Preview: WFO Rules Popup",
    placeholder: "Enter rules content for WFO Check-in/out popup...",
    minHeight: "min-h-[170px]",
    icon: <Clock3 className="size-4 text-blue-600" />,
  },
  {
    id: "sub-leave-rules",
    key: "rules_leave_sick",
    title: "Leave & Sick Request Rules",
    previewLabel: "Live Preview: Leave & Sick Rules Popup",
    placeholder: "Enter rules content for Leave & Sick Request popup...",
    minHeight: "min-h-[170px]",
    icon: <HelpCircle className="size-4 text-violet-600" />,
  },
  {
    id: "sub-correction-rules",
    key: "rules_correction",
    title: "Attendance Correction Rules",
    previewLabel: "Live Preview: Correction Rules Popup",
    placeholder: "Enter rules content for Attendance Correction popup...",
    minHeight: "min-h-[170px]",
    icon: <FileText className="size-4 text-emerald-600" />,
  },
  {
    key: "rules_wfh_plan",
    title: "WFH Work Plan Rules",
    previewLabel: "Live Preview: WFH Plan Rules Popup",
    placeholder: "Enter rules content for WFH Work Plan popup...",
    minHeight: "min-h-[100px]",
    icon: <CheckCircle className="size-4 text-amber-600" />,
  },
  {
    key: "rules_wfh_report",
    title: "WFH Work Report Rules",
    previewLabel: "Live Preview: WFH Report Rules Popup",
    placeholder: "Enter rules content for WFH Work Report popup...",
    minHeight: "min-h-[100px]",
    icon: <CheckCircle className="size-4 text-emerald-600" />,
  },
];

type Props = {
  rules: HelpRules;
  onChange: <K extends keyof HelpRules>(key: K, val: HelpRules[K]) => void;
};

/** Security limit inputs and paired rich-text rule editors with live popup previews. */
export function HelpRulesSection({ rules, onChange }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/20 space-y-3 shadow-xs">
          <label className="text-sm font-semibold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
            <Calendar className="size-4 text-emerald-600" />
            Max Correction Window
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={365}
              value={rules.max_correction_days ?? 14}
              onChange={(e) => onChange("max_correction_days", parseInt(e.target.value, 10) || 0)}
              className="max-w-[100px] h-9 text-xs"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">days ago</span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Allowed date range for submitting attendance corrections.
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/20 space-y-3 shadow-xs">
          <label className="text-sm font-semibold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
            <HelpCircle className="size-4 text-amber-600" />
            Max QR PIN Attempts
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={3}
              max={20}
              value={rules.qr_pin_max_attempts ?? 10}
              onChange={(e) => onChange("qr_pin_max_attempts", parseInt(e.target.value, 10) || 10)}
              className="max-w-[100px] h-9 text-xs"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">attempts</span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Max failed 6-digit PIN entries during unauthenticated QR scan (min: 3, max: 20).
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/20 space-y-3 shadow-xs">
          <label className="text-sm font-semibold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
            <Clock3 className="size-4 text-indigo-600" />
            PIN Lockout Window
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={5}
              max={60}
              step={5}
              value={rules.qr_pin_window_minutes ?? 15}
              onChange={(e) => onChange("qr_pin_window_minutes", parseInt(e.target.value, 10) || 15)}
              className="max-w-[100px] h-9 text-xs"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">minutes</span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Lockout window duration after reaching maximum failed attempts (min: 5, max: 60 min).
          </p>
        </div>
      </div>

      {RULE_SECTIONS.map((sec) => (
        <div
          key={sec.key}
          id={sec.id}
          className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/20 grid gap-5 lg:grid-cols-2 scroll-mt-28 shadow-xs"
        >
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
              {sec.icon}
              {sec.title}
            </label>
            <RichTextEditor
              value={rules[sec.key]}
              onChange={(val) => onChange(sec.key, val)}
              placeholder={sec.placeholder}
            />
          </div>
          <div className="space-y-2 flex flex-col">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{sec.previewLabel}</span>
            <div
              className={`rules-rich-editor flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 ${sec.minHeight}`}
              dangerouslySetInnerHTML={{ __html: rules[sec.key] || "<i>No rules content</i>" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
