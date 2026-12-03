import type { LucideIcon } from "lucide-react";
import { SectionCard } from "./section-card";

/** SectionCard dengan konten flush — pola kartu-tabel (F5.4). */
export function TableCard({
  title,
  description,
  icon,
  action,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <SectionCard title={title} description={description} icon={icon} action={action} flush>
      {children}
    </SectionCard>
  );
}
