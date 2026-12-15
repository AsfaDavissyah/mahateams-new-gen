"use client";

import { useState } from "react";
import { CalendarRange, HelpCircle, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SectionCard } from "@/components/shared/card/section-card";
import { getMood } from "@/lib/signals/moods";
import {
  PICKET_DAYS,
  PicketEditDialog,
  type PicketMember,
} from "./_components/picket-edit-dialog";

type Props = {
  members: PicketMember[];
  isManager: boolean;
};

export function PicketBoardClient({ members, isManager }: Props) {
  const [editOpen, setEditOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<PicketMember | null>(null);
  const [editRevision, setEditRevision] = useState(0);

  const grouped = PICKET_DAYS.reduce(
    (acc, day) => {
      acc[day.key] = members.filter((m) => {
        if (!m.picketDay) return false;
        return m.picketDay
          .split(",")
          .map((d) => d.trim().toUpperCase())
          .includes(day.key);
      });
      return acc;
    },
    {} as Record<string, PicketMember[]>,
  );

  const unscheduled = members.filter((m) => !m.picketDay || m.picketDay.trim() === "");

  const handleOpenEdit = (member: PicketMember) => {
    setEditingMember(member);
    setEditRevision((r) => r + 1);
    setEditOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4">
        {PICKET_DAYS.map((day) => {
          const list = grouped[day.key] || [];
          return (
            <Card key={day.key} className="shadow-none border border-zinc-200 dark:border-zinc-800 flex flex-col h-full min-h-[300px]">
              <CardHeader className="p-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-zinc-900 dark:text-zinc-50">{day.label}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {list.length} {list.length === 1 ? "Person" : "People"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-2 flex-grow space-y-2 overflow-y-auto">
                {list.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-zinc-400 dark:text-zinc-600">
                    <HelpCircle className="size-5 mb-1 opacity-50" />
                    <span className="text-[10px]">No schedule assigned</span>
                  </div>
                ) : (
                  list.map((m) => (
                    <div
                      key={`${m.id}-${day.key}`}
                      onClick={isManager ? () => handleOpenEdit(m) : undefined}
                      className={`group rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 text-xs transition-all ${
                        isManager ? "cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-700 hover:shadow-sm" : ""
                      }`}
                      title={isManager ? "Click to modify picket days" : undefined}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm select-none" title={getMood(m.currentMood).label}>
                            {getMood(m.currentMood).emoji}
                          </span>
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100 break-words line-clamp-1" title={m.name}>
                            {m.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <SectionCard
        title="Unscheduled Staff"
        description="List of active staff members who are not assigned to any weekly picket days."
        icon={CalendarRange}
      >
        {unscheduled.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg p-3 border border-zinc-150 dark:border-zinc-800/80">
            <UserCheck className="size-4 text-emerald-600" />
            <span>All active staff have been scheduled for routine picket duties.</span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((m) => (
              <div
                key={m.id}
                onClick={isManager ? () => handleOpenEdit(m) : undefined}
                className={`inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs transition-colors ${
                  isManager ? "cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/40" : ""
                }`}
                title={isManager ? "Click to assign picket days" : undefined}
              >
                <span className="text-sm select-none" title={getMood(m.currentMood).label}>
                  {getMood(m.currentMood).emoji}
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">{m.name}</span>
                <Badge variant="outline" className="text-[9px] px-1 py-0">
                  {m.memberStatus === "INTERN" ? "Intern" : "Team"}
                </Badge>
                {isManager && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEdit(m);
                    }}
                    className="h-5 w-5 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 ml-1"
                    title="Assign Picket Day"
                  >
                    +
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <PicketEditDialog
        key={editingMember ? `${editingMember.id}-${editRevision}` : "empty-picket"}
        open={editOpen}
        onOpenChange={(v) => {
          setEditOpen(v);
          if (!v) setEditingMember(null);
        }}
        member={editingMember}
      />
    </div>
  );
}
