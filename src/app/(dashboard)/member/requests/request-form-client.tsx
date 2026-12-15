"use client";

import { useState } from "react";
import { addDays, format, startOfDay } from "date-fns";
import { CalendarDays } from "lucide-react";
import { SubmitButton } from "@/components/shared/form/submit-button";
import { CalendarPresetsDatePicker, type RequestType } from "@/components/ui/calendar-presets";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getDurationLabel } from "@/lib/calendar/workday-calc";
import { createRequestAction } from "./actions";
import { RequestRulesDialog } from "./_components/request-rules-dialog";
import { RequestGuideBanner } from "./_components/request-guide-banner";

type Props = {
  canRequestReplacementDay: boolean;
  rulesContent?: string;
  offDaysOfWeek?: number[];
  holidayDates?: string[];
  replacementDates?: string[];
};

export function RequestFormClient({
  canRequestReplacementDay,
  rulesContent,
  offDaysOfWeek = [0, 1],
  holidayDates = [],
  replacementDates = [],
}: Props) {
  const [selectedType, setSelectedType] = useState<RequestType>("PERMISSION");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleTypeChange = (newType: RequestType) => {
    setSelectedType(newType);
    const todayStr = format(startOfDay(new Date()), "yyyy-MM-dd");
    const tomorrowStr = format(addDays(startOfDay(new Date()), 1), "yyyy-MM-dd");

    if (newType === "SICK") {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (newType === "PERMISSION" || newType === "LEAVE") {
      if (!startDate || startDate <= todayStr) setStartDate(tomorrowStr);
      if (endDate && endDate < tomorrowStr) setEndDate(tomorrowStr);
    }
  };

  const durationLabel = getDurationLabel({
    startDateStr: startDate,
    endDateStr: endDate,
    offDaysOfWeek,
    holidayDates,
    replacementDates,
  });

  return (
    <form
      action={async (formData) => {
        setLoading(true);
        try {
          await createRequestAction(formData);
        } finally {
          setLoading(false);
        }
      }}
      method="POST"
      encType="multipart/form-data"
      className="grid gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="request-type" className="text-sm font-medium flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span>Request Type</span>
            <span className="text-red-500">*</span>
          </div>
          <RequestRulesDialog rulesContent={rulesContent} />
        </label>
        <select
          id="request-type"
          name="type"
          value={selectedType}
          onChange={(e) => handleTypeChange(e.target.value as RequestType)}
          className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-3 text-sm outline-none focus:border-zinc-950 dark:focus:border-zinc-300 focus:ring-1 focus:ring-zinc-950 dark:focus:ring-zinc-300"
          required
        >
          <option value="PERMISSION">Personal Leave / Private</option>
          <option value="SICK">Official Sick Leave</option>
          <option value="DISPENSATION">Official Dispensation</option>
          {canRequestReplacementDay && <option value="LEAVE">Annual Leave</option>}
          <option value="WFH">Work From Home</option>
        </select>
      </div>

      <RequestGuideBanner selectedType={selectedType} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="request-date-range" className="text-sm font-medium">
          Date / Period <span className="text-red-500">*</span>
        </label>
        <CalendarPresetsDatePicker
          id="request-date-range"
          startDate={startDate}
          endDate={endDate}
          onRangeChange={({ startDate: s, endDate: e }) => {
            setStartDate(s);
            setEndDate(e);
          }}
          requestType={selectedType}
          placeholder="Select date or date range"
          offDaysOfWeek={offDaysOfWeek}
          holidayDates={holidayDates}
          replacementDates={replacementDates}
        />
      </div>

      {durationLabel ? (
        <p className={`-mt-2 text-xs font-medium ${durationLabel === "Invalid date range" ? "text-red-600" : "text-zinc-500 dark:text-zinc-400"}`}>
          {durationLabel}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="reason" className="text-sm font-medium">
          Reason / Description <span className="text-red-500">*</span>
        </label>
        <Textarea id="reason" name="reason" placeholder="Briefly explain the reason for your request..." required rows={4} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="attachment" className="text-sm font-medium">
          File Attachment{" "}
          <span className="text-xs font-normal text-zinc-500">
            ({selectedType === "DISPENSATION" || selectedType === "SICK" ? "required" : "optional"}, max 2MB)
          </span>
        </label>
        <Input
          id="attachment"
          name="attachment"
          type="file"
          accept="image/*,application/pdf"
          required={selectedType === "DISPENSATION" || selectedType === "SICK"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && file.size > 2 * 1024 * 1024) {
              alert("The file exceeds the 2 MB limit. Please choose a smaller file.");
              e.target.value = "";
            }
          }}
          className="cursor-pointer file:mr-4 file:rounded-md file:border-0 file:bg-zinc-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-zinc-800"
        />
      </div>

      <SubmitButton
        pending={loading}
        icon={<CalendarDays className="size-4" />}
        loadingText="Submitting..."
        className="w-full mt-2"
      >
        Submit Request
      </SubmitButton>
    </form>
  );
}
