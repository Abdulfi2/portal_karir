import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Pembungkus lebar konten halaman (bukan komponen shadcn, milik proyek). */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-5xl px-4 sm:px-6", className)}
      {...props}
    />
  );
}
