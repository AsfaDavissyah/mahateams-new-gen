"use client";

import type { MetricType } from "../page";
import { METRIC_CONFIG, type DetailSummary } from "./detail-config";

type Props = {
  metric: MetricType;
  summary: DetailSummary;
  onSelect: (metric: MetricType) => void;
};

/** Grid of quick metric selector tiles for the attendance detail report. */
export function DetailMetricGrid({ metric, summary, onSelect }: Props) {
  const items = [
    { key: "TOTAL", count: summary.total },
    { key: "ON_TIME", count: summary.onTime },
    { key: "LATE", count: summary.late },
    { key: "SICK", count: summary.sick },
    { key: "ALPHA", count: summary.alpha },
    { key: "WFH", count: summary.wfh },
    { key: "LEAVE", count: summary.leave },
    { key: "MINUS_WORKDAYS", count: summary.minusWorkdays },
  ] as const;

  return (
    <section className="grid gap-2.5 grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 no-print">
      {items.map((m) => {
        const cfg = METRIC_CONFIG[m.key];
        const IconComp = cfg.icon;
        const isActive = metric === m.key;

        return (
          <button
            key={m.key}
            type="button"
            onClick={() => onSelect(m.key)}
            className={`flex flex-col items-start p-3 rounded-lg border text-left transition-all duration-150 ${
              isActive
                ? `${cfg.bgActive} border-2 shadow-sm`
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="text-xs font-medium text-muted-foreground truncate">
                {cfg.label}
              </span>
              <IconComp className={`size-3.5 ${cfg.color}`} />
            </div>
            <span className={`text-xl font-bold ${cfg.color}`}>
              {m.count}
            </span>
          </button>
        );
      })}
    </section>
  );
}
