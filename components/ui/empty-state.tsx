import type { ReactNode } from "react";
import { cn } from "./cn";

type EmptyStateProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Mis. `<Button href="/lowongan">Lihat lowongan</Button>` */
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-dashed border-zs-text/40 bg-zs-gray-soft px-6 py-12 text-center",
        className,
      )}
    >
      <p className="font-heading text-lg font-bold text-zs-text">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-prose">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
