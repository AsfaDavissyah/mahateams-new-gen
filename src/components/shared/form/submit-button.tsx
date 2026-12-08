"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

/** Submit button dengan pending state (F5.4) — auto-detect useFormStatus + fallback prop `pending`. */
export function SubmitButton({
  pending = false,
  loadingText,
  icon,
  children,
  disabled,
  name,
  value,
  ...props
}: {
  pending?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
} & React.ComponentProps<typeof Button>) {
  const status = useFormStatus();
  const isFormPending = pending || status.pending;
  const matchesIntent =
    name === undefined
      ? !status.data?.has("intent")
      : String(status.data?.get(name) ?? "") === String(value ?? "");
  const isSpinning = pending || (status.pending && matchesIntent);

  return (
    <Button
      type="submit"
      disabled={Boolean(disabled || isFormPending)}
      name={name}
      value={value}
      {...props}
    >
      {isSpinning ? (
        <Loader2
          data-icon={children ? "inline-start" : undefined}
          className="animate-spin"
        />
      ) : (
        icon
      )}
      {isSpinning && loadingText ? loadingText : children}
    </Button>
  );
}
