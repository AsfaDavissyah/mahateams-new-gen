"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

/** Submit button dengan pending state (F5.4) — pakai useFormStatus/useActionState. */
export function SubmitButton({
  pending = false,
  children,
  ...props
}: {
  pending?: boolean;
  children: React.ReactNode;
} & React.ComponentProps<typeof Button>) {
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && <Loader2 data-icon="inline-start" className="animate-spin" />}
      {children}
    </Button>
  );
}
