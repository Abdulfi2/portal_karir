import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { EmploymentType } from "@/lib/career/types";
import { EMPLOYMENT_TYPE_LABELS } from "./format";

const tones: Record<EmploymentType, BadgeTone> = {
  tetap: "green",
  kontrak: "orange",
  magang: "gray",
  relawan: "gray",
};

export function EmploymentBadge({ type }: { type: EmploymentType }) {
  return <Badge tone={tones[type]}>{EMPLOYMENT_TYPE_LABELS[type]}</Badge>;
}
