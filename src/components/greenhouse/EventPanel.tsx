import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from "recharts";
import { cn } from "@/lib/utils";
import { formatTime, type Reading } from "@/lib/greenhouse";

type Props = {
  title: string;
  subtitle: string;
  active: boolean;
  activeLabel: string;
  idleLabel: string;
  tone: "critical" | "warning";
  readings: Reading[];
  valueOf: (r: Reading) => number;
  triggeredOf: (r: Reading) => boolean;
};

export function EventPanel({
  title,
  subtitle,
  active,
  activeLabel,
  idleLabel,
  tone,
  readings,
  valueOf,
  triggeredOf,
}: Props) {
  const data = readings.slice(-24).map((r) => ({
    time: formatTime(r.created_at),
    value: valueOf(r),
    triggered: triggeredOf(r),
  }));
  const hits = data.filter((d) => d.triggered).length;

  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-[11px] font-medium",
            active
              ? tone === "critical"
                ? "border-destructive/50 bg-destructive/15 text-destructive"
                : "border-warning/50 bg-warning/15 text-warning"
              : "border-success/40 bg-success/10 text-success",
          )}
        >
          {active ? activeLabel : idleLabel}
        </span>
      </div>

      <div className="mt-5 h-[110px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis dataKey="time" hide />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {data.map((d, i) => (
                <Cell
                  key={i}
                  fill={
                    d.triggered
                      ? tone === "critical"
                        ? "var(--color-destructive)"
                        : "var(--color-warning)"
                      : "var(--color-accent)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 font-mono text-[11px] text-muted-foreground">
        {hits} trigger{hits === 1 ? "" : "s"} in last {data.length} samples
      </p>
    </div>
  );
}
