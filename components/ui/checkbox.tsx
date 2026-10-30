import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  label: ReactNode;
};

/** Checkbox dengan label yang ikut bisa diklik (area sentuh >= 44px). */
export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base",
        className,
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-zs-green-dark aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-zs-orange-dark"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
