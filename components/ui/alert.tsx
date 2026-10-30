import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type AlertVariant = "info" | "success" | "error";

const boxes: Record<AlertVariant, string> = {
  info: "border-zs-text/60 bg-zs-gray-soft",
  success: "border-zs-green bg-zs-green/10",
  error: "border-zs-orange bg-zs-orange/10",
};

const titles: Record<AlertVariant, string> = {
  info: "text-zs-text",
  success: "text-zs-green-dark",
  error: "text-zs-orange-dark",
};

type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  variant?: AlertVariant;
  title?: ReactNode;
};

/** Pesan status. `error` memakai role="alert", lainnya role="status". */
export function Alert({
  variant = "info",
  title,
  className,
  children,
  ...props
}: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md border-l-4 p-4 text-zs-text",
        boxes[variant],
        className,
      )}
      {...props}
    >
      {title && (
        <p className={cn("font-heading font-bold", titles[variant])}>{title}</p>
      )}
      {children && <div className={cn(title ? "mt-1" : "")}>{children}</div>}
    </div>
  );
}
