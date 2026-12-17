import { Badge } from "@/components/ui/badge";
import { TableCard } from "@/components/shared/card/table-card";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface PersonalScheduleRow {
  id: string;
  dateLabel: string;
  workMode: string;
  studioName: string;
  note: string;
}

export function PersonalSchedulesList({ items }: { items: PersonalScheduleRow[] }) {
  return (
    <TableCard title="Custom Schedules This Month" description="List of personal schedules overriding default settings.">
      {/* Mobile stacked cards */}
      <div className="md:hidden">
        {items.length === 0 ? (
          <EmptyState title="No custom personal schedules for this month." />
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <div key={item.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold tabular-nums">{item.dateLabel}</span>
                  <Badge variant={item.workMode === "WFH" ? "secondary" : "outline"} className="shrink-0">
                    {item.workMode}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">Studio: {item.studioName}</p>
                {item.note !== "-" && (
                  <p className="text-xs text-muted-foreground break-words">{item.note}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Studio</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="p-0">
                  <EmptyState title="No custom personal schedules for this month." />
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="tabular-nums">{item.dateLabel}</TableCell>
                  <TableCell>
                    <Badge variant={item.workMode === "WFH" ? "secondary" : "outline"}>
                      {item.workMode}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.studioName}</TableCell>
                  <TableCell>{item.note}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </TableCard>
  );
}
