import type { LucideIcon } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/infra/utils";

/**
 * Kartu section dengan header standar (F5.4).
 * Komposisi `shadow-none` + header layout — bukan pengganti primitif shadcn.
 * Maks 5 prop; kalau butuh lebih, pakai Card/CardHeader mentah.
 */
export function SectionCard({
  title,
  description,
  icon: Icon,
  action,
  flush = false,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  /** true = konten nempel tanpa padding (untuk tabel/list full-bleed). */
  flush?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("shadow-none", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {Icon && (
            <Icon className="size-5 text-blue-700 dark:text-blue-400" />
          )}
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className={flush ? "p-0" : undefined}>{children}</CardContent>
    </Card>
  );
}
