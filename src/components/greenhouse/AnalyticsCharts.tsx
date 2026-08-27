import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTime, statsFor, type Reading } from "@/lib/greenhouse";
import type { Settings } from "@/lib/settings";

const tooltipStyle = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: "12px",
  fontSize: 12,
  color: "var(--color-popover-foreground)",
};

const axisTick = { fontSize: 11, fill: "var(--color-muted-foreground)" };

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel p-5">
      <div>
        <h3 className="font-display text-base font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="mt-5 h-[240px] w-full">{children}</div>
    </div>
  );
}

export function RainTrendChart({ readings, settings }: { readings: Reading[]; settings: Settings }) {
  const data = readings.map((r) => ({
    time: formatTime(r.created_at),
    moisture: Math.max(0, 4095 - r.rain_value),
    raw: r.rain_value,
  }));

  return (
    <Panel title="Moisture trend" subtitle="Rain module (higher = wetter surface)">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="time" tick={axisTick} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} width={48} />
          <Tooltip contentStyle={tooltipStyle} />
          <ReferenceLine
            y={Math.max(0, 4095 - settings.rain_threshold)}
            stroke="var(--color-warning)"
            strokeDasharray="4 4"
            label={{ value: "wet", fill: "var(--color-warning)", fontSize: 11, position: "left" }}
          />
          <Area
            type="monotone"
            dataKey="moisture"
            stroke="var(--color-chart-2)"
            strokeWidth={2}
            fill="url(#rainFill)"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Panel>
  );
}

export function HourlyAverageChart({ readings }: { readings: Reading[] }) {
  const buckets = new Map<string, { temps: number[]; hums: number[]; motion: number }>();
  for (const r of readings) {
    const d = new Date(r.created_at);
    const key = `${String(d.getHours()).padStart(2, "0")}:00`;
    const b = buckets.get(key) ?? { temps: [], hums: [], motion: 0 };
    if (r.temperature != null) b.temps.push(r.temperature);
    if (r.humidity != null) b.hums.push(r.humidity);
    if (r.motion_detected) b.motion += 1;
    buckets.set(key, b);
  }
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const data = [...buckets.entries()].map(([hour, b]) => ({
    hour,
    temperature: mean(b.temps),
    humidity: mean(b.hums),
    motion: b.motion,
  }));

  return (
    <Panel title="Hourly averages" subtitle="Mean climate per hour with motion event count">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="hour" tick={axisTick} tickLine={false} axisLine={false} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} width={44} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar
            dataKey="motion"
            name="Motion events"
            fill="var(--color-chart-4)"
            radius={[4, 4, 0, 0]}
            barSize={18}
          />
          <Line
            type="monotone"
            dataKey="temperature"
            name="Avg °C"
            stroke="var(--color-chart-1)"
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="humidity"
            name="Avg %"
            stroke="var(--color-chart-2)"
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Panel>
  );
}

export function ComfortGauge({ readings, settings }: { readings: Reading[]; settings: Settings }) {
  const temp = statsFor(readings, (r) => r.temperature);
  const hum = statsFor(readings, (r) => r.humidity);

  const inRange = (v: number | null | undefined, min: number, max: number) =>
    v == null ? 0 : Math.round(Math.max(0, Math.min(1, 1 - Math.abs(v - (min + max) / 2) / ((max - min) / 2 || 1))) * 100);

  const data = [
    {
      name: "Humidity",
      value: inRange(hum?.last, settings.humidity_min, settings.humidity_max),
      fill: "var(--color-chart-2)",
    },
    {
      name: "Temperature",
      value: inRange(temp?.last, settings.temp_min, settings.temp_max),
      fill: "var(--color-chart-1)",
    },
  ];

  const score = Math.round(data.reduce((a, d) => a + d.value, 0) / data.length);

  return (
    <Panel title="Comfort index" subtitle="How close the climate sits to your target band">
      <div className="relative h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            innerRadius="45%"
            outerRadius="95%"
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <RadialBar dataKey="value" cornerRadius={8} background isAnimationActive={false} />
            <Tooltip contentStyle={tooltipStyle} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-semibold">{score}</span>
          <span className="text-[11px] text-muted-foreground">comfort score</span>
        </div>
      </div>
    </Panel>
  );
}
