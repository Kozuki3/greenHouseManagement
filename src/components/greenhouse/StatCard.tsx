import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone?: "default" | "warning" | "critical" | "info";
};

const toneRing: Record<NonNullable<Props["tone"]>, string> = {
  default: "text-primary",
  warning: "text-warning",
  critical: "text-destructive",
  info: "text-info",
};

export function StatCard({ icon: Icon, label, value, unit, hint, tone = "default" }: Props) {
  return (
    <div className="panel grid-scan relative overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
        <Icon className={cn("h-5 w-5", toneRing[tone])} />
      </div>
      <div className="mt-6 flex items-baseline gap-1">
        <span className={cn("font-display text-4xl font-semibold", toneRing[tone])}>{value}</span>
        {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
      </div>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
