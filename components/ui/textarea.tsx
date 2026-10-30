import type { ComponentProps } from "react";
import { cn } from "./cn";
import { fieldClasses } from "./field-styles";

export function Textarea({
  className,
  rows = 4,
  ...props
}: ComponentProps<"textarea">) {
  return (
    <textarea rows={rows} className={cn(fieldClasses, className)} {...props} />
  );
}
