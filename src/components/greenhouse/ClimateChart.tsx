import {
  Area,
  ComposedChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTime, type Reading } from "@/lib/greenhouse";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";

export function ClimateChart({
  readings,
  settings = DEFAULT_SETTINGS,
}: {
  readings: Reading[];
  settings?: Settings;
}) {
  const data = readings.map((r) => ({
    time: formatTime(r.created_at),
    temperature: r.temperature ?? null,
    humidity: r.humidity ?? null,
  }));

  return (
    <div className="panel p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Climate trend</h2>
          <p className="text-xs text-muted-foreground">
            DHT11 temperature and humidity against your configured thresholds
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <i className="h-2 w-6 rounded-full bg-chart-1" /> Temperature °C
          </span>
          <span className="flex items-center gap-2">
            <i className="h-2 w-6 rounded-full bg-chart-2" /> Humidity %
          </span>
        </div>
      </div>

      <div className="mt-6 h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.42} />
                <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              contentStyle={{
                background: "var(--color-popover)",
                border: "1px solid var(--color-border)",
                borderRadius: "12px",
                fontSize: 12,
                color: "var(--color-popover-foreground)",
              }}
            />
            <Area
              type="monotone"
              dataKey="temperature"
              stroke="var(--color-chart-1)"
              strokeWidth={2}
              fill="url(#tempFill)"
              connectNulls
              dot={false}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="humidity"
              stroke="var(--color-chart-2)"
              strokeWidth={2}
              fill="transparent"
              connectNulls
              dot={false}
              isAnimationActive={false}
            />
            <ReferenceLine
              y={settings.temp_max}
              stroke="var(--color-warning)"
              strokeDasharray="4 4"
              label={{
                value: `max ${settings.temp_max}°`,
                position: "insideTopRight",
                fill: "var(--color-muted-foreground)",
                fontSize: 10,
              }}
            />
            <ReferenceLine
              y={settings.heat_risk_temp}
              stroke="var(--color-destructive)"
              strokeDasharray="4 4"
              label={{
                value: `heat risk ${settings.heat_risk_temp}°`,
                position: "insideTopRight",
                fill: "var(--color-muted-foreground)",
                fontSize: 10,
              }}
            />

          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
