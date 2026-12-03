import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Bar filter dengan tombol reset opsional (F5.4). */
export function FilterBar({
  children,
  onReset,
}: {
  children: React.ReactNode;
  onReset?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
      {onReset && (
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );
}
