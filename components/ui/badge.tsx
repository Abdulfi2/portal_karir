import type { ComponentProps } from "react";
import { cn } from "./cn";

export type BadgeTone = "green" | "orange" | "gray";

const tones: Record<BadgeTone, string> = {
  green: "border-zs-green bg-zs-green/10 text-zs-green-dark",
  orange: "border-zs-orange bg-zs-orange/10 text-zs-orange-dark",
  gray: "border-zs-gray bg-zs-gray-soft text-zs-text",
};

type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone };

export function Badge({ tone = "gray", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
