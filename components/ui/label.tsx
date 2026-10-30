import type { ComponentProps } from "react";
import { cn } from "./cn";

type LabelProps = ComponentProps<"label"> & { required?: boolean };

export function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <label
      className={cn("mb-1.5 block text-sm font-semibold text-zs-text", className)}
      {...props}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-zs-orange-dark" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
