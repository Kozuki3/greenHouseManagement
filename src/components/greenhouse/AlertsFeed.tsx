import { BellRing, CloudRain, ShieldAlert } from "lucide-react";
import { alertsFor, formatTime, type Reading } from "@/lib/greenhouse";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export function AlertsFeed({
  readings,
  settings = DEFAULT_SETTINGS,
}: {
  readings: Reading[];
  settings?: Settings;
}) {
  const events = alertsFor(readings, settings);


  return (
    <div className="panel flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Alert log</h2>
        <BellRing className="h-4 w-4 text-warning" />
      </div>

      <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
        {events.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No alerts recorded. Greenhouse is nominal.
          </p>
        ) : (
          events.map((e) => (
            <div
              key={e.id}
              className={cn(
                "flex items-start gap-3 rounded-lg border px-3 py-3",
                e.level === "critical"
                  ? "border-destructive/40 bg-destructive/10"
                  : "border-warning/40 bg-warning/10",
              )}
            >
              {e.level === "critical" ? (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              ) : (
                <CloudRain className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium">{e.label}</p>
                <p className="truncate text-xs text-muted-foreground">{e.detail}</p>
              </div>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
                {formatTime(e.at)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
