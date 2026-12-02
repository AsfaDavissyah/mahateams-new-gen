import { Badge } from "@/components/ui/badge";

export function PageHeader({
  badge,
  title,
  description,
}: {
  badge?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6">
      {badge && (
        <Badge variant="outline" className="mb-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800">
          {badge}
        </Badge>
      )}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {description && (
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      )}
    </div>
  );
}
