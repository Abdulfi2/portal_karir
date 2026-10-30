import type { ComponentProps } from "react";
import { cn } from "./cn";
import { fieldClasses } from "./field-styles";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(fieldClasses, "cursor-pointer pr-8", className)}
      {...props}
    />
  );
}
