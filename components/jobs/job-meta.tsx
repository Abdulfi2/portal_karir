import type { ReactNode } from "react";
import { CalendarClockIcon, MapPinIcon } from "lucide-react";
import type { JobSummary } from "@/lib/career/career-api";
import { cn } from "@/lib/utils";
import { formatDate } from "./format";

type JobMetaProps = {
  unit: JobSummary["unit"];
  closeDate: JobSummary["close_date"];
  className?: string;
};

/** Unit/cabang dan batas lamaran. Ikon dekoratif (aria-hidden). */
export function JobMeta({ unit, closeDate, className }: JobMetaProps) {
  return (
    <dl className={cn("flex flex-col gap-2 text-sm text-muted-foreground", className)}>
      {unit && (
        <MetaRow icon={<MapPinIcon aria-hidden="true" />} label="Unit">
          {unit}
        </MetaRow>
      )}
      <MetaRow icon={<CalendarClockIcon aria-hidden="true" />} label="Batas lamaran">
        {closeDate ? (
          <time dateTime={closeDate}>{formatDate(closeDate)}</time>
        ) : (
          "Dibuka sampai posisi terisi"
        )}
      </MetaRow>
    </dl>
  );
}

function MetaRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-zs-orange-dark [&_svg]:size-4">{icon}</span>
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
