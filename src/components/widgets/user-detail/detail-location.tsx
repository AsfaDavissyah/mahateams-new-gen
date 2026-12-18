"use client";

import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/infra/utils";
import { type DetailRecord, formatLocationValidation } from "./detail-dialog-helpers";

export function DetailLocationTab({
  record,
  hasCheckIn,
  hasCheckOut,
  activeMapTab,
  onMapTabChange,
}: {
  record: DetailRecord;
  hasCheckIn: boolean;
  hasCheckOut: boolean;
  activeMapTab: "in" | "out";
  onMapTabChange: (tab: "in" | "out") => void;
}) {
  const showInMap = activeMapTab === "in" && hasCheckIn;
  const lat = showInMap ? record.checkInLatitude : record.checkOutLatitude;
  const lng = showInMap ? record.checkInLongitude : record.checkOutLongitude;

  return (
    <TabsContent value="location" className="space-y-4 pt-3">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 sm:p-4 space-y-4 shadow-sm min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm min-w-0">
          <div className="min-w-0">
            <span className="text-xs text-zinc-400 block font-medium">Recorded Studio</span>
            <span className="font-semibold text-zinc-850 dark:text-zinc-200 mt-1 block break-words">
              {record.locationStudio?.name || record.ownerStudio.name}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-zinc-400 block font-medium">Validation Status</span>
            <div className="mt-1">
              <Badge
                variant="outline"
                className={
                  record.locationValidationStatus === "OUTSIDE_RADIUS"
                    ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300 font-semibold"
                    : record.locationValidationStatus === "INSIDE_RADIUS"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300 font-semibold"
                    : "font-semibold"
                }
              >
                {formatLocationValidation(record.locationValidationStatus || "")}
              </Badge>
            </div>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-zinc-400 block font-medium">Distance to Studio</span>
            <span className="font-semibold text-zinc-850 dark:text-zinc-200 mt-1 block tabular-nums">
              {typeof record.distanceMeters === "number" ? `${Math.round(record.distanceMeters)} meters` : "N/A"}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-xs text-zinc-400 block font-medium">GPS Coordinates (In / Out)</span>
            <div className="text-xs text-zinc-650 dark:text-zinc-450 font-mono tabular-nums mt-1 space-y-1 min-w-0">
              <p className="flex items-center gap-1.5 min-w-0 break-all">
                <span className="w-8 shrink-0 font-semibold text-zinc-400">In:</span>
                {record.checkInLatitude && record.checkInLongitude
                  ? `${record.checkInLatitude.toFixed(5)}, ${record.checkInLongitude.toFixed(5)}`
                  : "N/A"}
              </p>
              <p className="flex items-center gap-1.5 min-w-0 break-all">
                <span className="w-8 shrink-0 font-semibold text-zinc-400">Out:</span>
                {record.checkOutLatitude && record.checkOutLongitude
                  ? `${record.checkOutLatitude.toFixed(5)}, ${record.checkOutLongitude.toFixed(5)}`
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>

        {(hasCheckIn || hasCheckOut) && (
          <div className="border-t border-zinc-100 dark:border-zinc-800/80 pt-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <MapPin className="size-4 text-emerald-600" />
              Location Map Visualization
            </p>
            {hasCheckIn && hasCheckOut && (
              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg w-fit">
                {(["in", "out"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onMapTabChange(tab)}
                    className={cn(
                      "px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer",
                      activeMapTab === tab
                        ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm"
                        : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    )}
                  >
                    {tab === "in" ? "Check-in Map" : "Check-out Map"}
                  </button>
                ))}
              </div>
            )}
            {lat !== null && lat !== undefined && lng !== null && lng !== undefined && (
              <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm bg-zinc-50 dark:bg-zinc-950">
                <iframe
                  src={`https://maps.google.com/maps?q=${lat},${lng}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
                  width="100%"
                  height="240"
                  style={{ border: 0 }}
                  className="w-full block h-48 sm:h-60"
                  allowFullScreen
                  loading="lazy"
                />
                <div className="px-3 py-2.5 bg-zinc-50/80 dark:bg-zinc-900/60 border-t border-zinc-100 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0">
                  <span className="break-all tabular-nums">Showing {showInMap ? "Check-in" : "Check-out"} Coordinates: {lat.toFixed(6)}, {lng.toFixed(6)}</span>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold min-h-9 inline-flex items-center shrink-0">
                    Open in Google Maps
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </TabsContent>
  );
}
