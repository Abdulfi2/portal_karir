import type { ReactNode } from "react";
import { Building2Icon, CalendarClockIcon, MapPinIcon } from "lucide-react";
import type { JobListItem } from "@/lib/career/types";
import { cn } from "@/lib/utils";
import { formatDate } from "./format";

type JobMetaProps = Pick<JobListItem, "department" | "location" | "closesAt"> & {
  className?: string;
};

/** Departemen, lokasi, dan batas lamaran. Ikon dekoratif (aria-hidden). */
export function JobMeta({ department, location, closesAt, className }: JobMetaProps) {
  return (
    <dl className={cn("flex flex-col gap-2 text-sm text-muted-foreground", className)}>
      <MetaRow icon={<Building2Icon aria-hidden="true" />} label="Departemen">
        {department}
      </MetaRow>
      <MetaRow icon={<MapPinIcon aria-hidden="true" />} label="Lokasi">
        {location}
      </MetaRow>
      <MetaRow icon={<CalendarClockIcon aria-hidden="true" />} label="Batas lamaran">
        {closesAt ? (
          <time dateTime={closesAt}>{formatDate(closesAt)}</time>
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
