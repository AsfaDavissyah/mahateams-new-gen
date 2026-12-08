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
        <Badge variant="outline" className="mb-2 bg-background/80 backdrop-blur-sm">
          {badge}
        </Badge>
      )}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {description && (
        <p className="mt-1.5 text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
