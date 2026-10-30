import type { ReactNode } from "react";
import type { JobListItem } from "@/lib/career/types";
import { formatDate } from "./format";

type JobMetaProps = Pick<JobListItem, "department" | "location" | "closesAt">;

/** Departemen, lokasi, dan batas lamaran. Ikon dekoratif (aria-hidden). */
export function JobMeta({ department, location, closesAt }: JobMetaProps) {
  return (
    <dl className="flex flex-col gap-1.5">
      <MetaRow icon={<BuildingIcon />} label="Departemen">
        {department}
      </MetaRow>
      <MetaRow icon={<PinIcon />} label="Lokasi">
        {location}
      </MetaRow>
      <MetaRow icon={<CalendarIcon />} label="Batas lamaran">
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
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-zs-green-dark">{icon}</span>
      <dt className="sr-only">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

function BuildingIcon() {
  return (
    <svg {...iconProps}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
