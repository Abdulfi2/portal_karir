import type { ComponentProps } from "react";
import { cn } from "./cn";
import { fieldClasses } from "./field-styles";

/** Saat error: set `aria-invalid` dan `aria-describedby` ke id FieldError. */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClasses, className)} {...props} />;
}
