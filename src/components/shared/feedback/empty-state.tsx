import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

/** Empty state tabel/list (F5.4). */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <Icon className="size-8 text-muted-foreground/50" />
      <p className="text-sm font-medium text-foreground/80">{title}</p>
      {description && (
        <p className="max-w-sm text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
