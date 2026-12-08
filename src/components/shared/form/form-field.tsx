import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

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
        {required && <span className="text-destructive"> *</span>}
      </FieldLabel>
      {children}
      {hint && !error && <FieldDescription className="text-xs">{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}
