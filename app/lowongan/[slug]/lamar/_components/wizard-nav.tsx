"use client";

import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Penunjuk langkah. Langkah yang sudah pernah dibuka bisa diklik; langkah berikutnya tidak
 * (validasi per langkah tetap lewat tombol "Lanjut").
 */
export function StepIndicator({
  titles,
  current,
  reached,
  errorSteps,
  onSelect,
}: {
  titles: string[];
  current: number;
  /** Langkah terjauh yang sudah dibuka. */
  reached: number;
  /** Langkah yang masih punya error. */
  errorSteps: Set<number>;
  onSelect: (step: number) => void;
}) {
  return (
    <nav aria-label="Langkah pengisian">
      <ol className="flex gap-1.5">
        {titles.map((title, i) => {
          const step = i + 1;
          const isCurrent = step === current;
          const done = step < current || (step <= reached && !isCurrent);
          const hasError = errorSteps.has(step);
          const status = hasError ? " (perlu diperbaiki)" : isCurrent ? "" : step <= reached ? " (sudah dibuka)" : "";
          const content = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 items-center justify-center rounded-full text-xs font-semibold ring-1 transition-colors duration-200",
                  isCurrent && "bg-primary text-primary-foreground ring-primary",
                  !isCurrent && done && "bg-zs-green/15 text-zs-green-dark ring-zs-green",
                  !isCurrent && !done && "bg-background text-muted-foreground ring-zs-gray",
                  hasError && !isCurrent && "bg-destructive/10 text-destructive ring-destructive",
                )}
              >
                {done && !hasError ? <CheckIcon className="size-3.5" /> : step}
              </span>
              <span
                aria-hidden="true"
                className={cn("h-1 w-full rounded-full", step <= current ? "bg-primary" : "bg-zs-gray")}
              />
              <span className="sr-only">
                Langkah {step}: {title}
                {status}
              </span>
            </>
          );
          const className = "flex h-14 w-full flex-col items-center justify-center gap-1.5 rounded-lg";
          return (
            <li key={step} className="flex-1" aria-current={isCurrent ? "step" : undefined}>
              {step <= reached && !isCurrent ? (
                <button
                  type="button"
                  onClick={() => onSelect(step)}
                  className={cn(className, "cursor-pointer transition-colors duration-200 hover:bg-muted")}
                >
                  {content}
                </button>
              ) : (
                <div className={className}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
