import { Field, FieldError, FieldLabel } from "@/components/ui/field";

/** Field form dengan label + error + hint (F5.4). */
export function FormField({
  label,
  error,
  required = false,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Field className={className} data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={htmlFor}>
        {label}
        {required && <span className="text-red-500"> *</span>}
      </FieldLabel>
      {children}
      {hint && !error && (
        <p className="text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>
      )}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}
