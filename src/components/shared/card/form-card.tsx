import type { LucideIcon } from "lucide-react";
import { SectionCard } from "./section-card";

/** SectionCard untuk konten form — header + konten biasa (F5.4). */
export function FormCard({
  title,
  description,
  icon,
  action,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <SectionCard title={title} description={description} icon={icon} action={action}>
      {children}
    </SectionCard>
  );
}
