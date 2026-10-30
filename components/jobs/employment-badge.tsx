import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type BadgeStyle = { variant: "default" | "outline" | "secondary"; className?: string };

// contract_type adalah label siap tampil dari HRIS ("PKWTT (tetap)", "PKWT (kontrak)",
// "Magang"), jadi gaya dipilih dari isi label. Pemetaan warna sesuai docs/UI-GUIDE.md.
function styleFor(label: string): BadgeStyle {
  const l = label.toLowerCase();
  if (l.includes("tetap")) return { variant: "default" };
  if (l.includes("kontrak")) {
    return { variant: "outline", className: "border-zs-orange text-zs-orange-dark" };
  }
  return { variant: "secondary" };
}

export function EmploymentBadge({
  contractType,
  className,
}: {
  contractType: string;
  className?: string;
}) {
  const { variant, className: variantClass } = styleFor(contractType);
  return (
    <Badge variant={variant} className={cn("h-6 px-2.5", variantClass, className)}>
      {contractType}
    </Badge>
  );
}
