import type { ComponentProps } from "react";
import { cn } from "./cn";

/**
 * Pesan error di bawah field; hubungkan lewat `aria-describedby={id}`.
 * Tidak merender apa pun bila `children` kosong.
 */
export function FieldError({
  className,
  children,
  ...props
}: ComponentProps<"p">) {
  if (!children) return null;
  return (
    <p
      className={cn("mt-1.5 text-sm font-medium text-zs-orange-dark", className)}
      {...props}
    >
      {children}
    </p>
  );
}
