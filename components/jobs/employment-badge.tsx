import { Badge } from "@/components/ui/badge";
import type { EmploymentType } from "@/lib/career/types";
import { cn } from "@/lib/utils";
import { EMPLOYMENT_TYPE_LABELS } from "./format";

// Pemetaan sesuai docs/UI-GUIDE.md (bagian Badge).
const variants: Record<
  EmploymentType,
  { variant: "default" | "outline" | "secondary"; className?: string }
> = {
  tetap: { variant: "default" },
  kontrak: { variant: "outline", className: "border-zs-orange text-zs-orange-dark" },
  magang: { variant: "secondary" },
  relawan: { variant: "secondary" },
};

export function EmploymentBadge({
  type,
  className,
}: {
  type: EmploymentType;
  className?: string;
}) {
  const { variant, className: variantClass } = variants[type];
  return (
    <Badge variant={variant} className={cn("h-6 px-2.5", variantClass, className)}>
      {EMPLOYMENT_TYPE_LABELS[type]}
    </Badge>
  );
}
