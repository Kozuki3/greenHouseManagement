import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  CloudRain,
  Droplets,
  Leaf,
  Radio,
  Settings2,
  ShieldCheck,
  Thermometer,
  Wifi,
  WifiOff,
} from "lucide-react";
import { StatCard } from "@/components/greenhouse/StatCard";
import { ClimateChart } from "@/components/greenhouse/ClimateChart";
import { EventPanel } from "@/components/greenhouse/EventPanel";
import { AlertsFeed } from "@/components/greenhouse/AlertsFeed";
import {
  ComfortGauge,
  HourlyAverageChart,
  RainTrendChart,
} from "@/components/greenhouse/AnalyticsCharts";
import { ThemeToggle } from "@/components/greenhouse/ThemeToggle";
import { formatTime, statsFor, useReadings } from "@/lib/greenhouse";
import { DEFAULT_SETTINGS, useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SGMIS — Smart Greenhouse Monitoring Dashboard" },
      {
        name: "description",
        content:
          "Live ESP32 greenhouse telemetry: temperature, humidity, rain detection and intruder motion alerts in one control center.",
      },
      { property: "og:title", content: "SGMIS — Smart Greenhouse Monitoring Dashboard" },
      {
        property: "og:description",
        content:
          "Live ESP32 greenhouse telemetry: temperature, humidity, rain detection and intruder motion alerts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data: settings = DEFAULT_SETTINGS } = useSettings();
  const { data: readings = [], isLoading, isError } = useReadings(settings.poll_interval_ms);
  const latest = readings[readings.length - 1];

  const lastSeenMs = latest ? Date.now() - new Date(latest.created_at).getTime() : Infinity;
  const online = lastSeenMs < Math.max(30_000, settings.poll_interval_ms * 5);

  const temp = latest?.temperature ?? null;
  const humidity = latest?.humidity ?? null;
  const heatRisk = temp != null && temp > settings.heat_risk_temp;
  const overheating = temp != null && temp > settings.temp_max;
  const tooCold = temp != null && temp < settings.temp_min;
  const humidityOut =
    humidity != null && (humidity > settings.humidity_max || humidity < settings.humidity_min);
  const wet = latest != null && latest.rain_value < settings.rain_threshold;
  const motion = Boolean(latest?.motion_detected) && settings.motion_alerts_enabled;

  const tempStats = statsFor(readings, (r) => r.temperature);
  const humStats = statsFor(readings, (r) => r.humidity);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-lg font-semibold leading-none">SGMIS</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Smart Greenhouse Monitoring &amp; Intrusion System
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-3 text-xs">
            <span
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5",
                online
                  ? "border-success/40 bg-success/10 text-success"
                  : "border-destructive/40 bg-destructive/10 text-destructive",
              )}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? "ESP32 online" : "ESP32 offline"}
            </span>
            <span className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-muted-foreground">
              <Radio className="h-3.5 w-3.5 text-primary" />
              {latest ? `Last packet ${formatTime(latest.created_at)}` : "Awaiting first packet"}
            </span>
            <ThemeToggle />
            <Link
              to="/settings"
              className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Settings
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {isError ? (
          <p className="panel p-4 text-sm text-destructive">
            Could not load telemetry from the backend.
          </p>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={Thermometer}
            label="Temperature"
            value={temp != null ? temp.toFixed(1) : "--"}
            unit="°C"
            tone={heatRisk ? "critical" : overheating || tooCold ? "warning" : "default"}
            hint={
              heatRisk
                ? `Heat risk — above ${settings.heat_risk_temp}°C`
                : overheating
                  ? `Above target ${settings.temp_max}°C`
                  : tooCold
                    ? `Below target ${settings.temp_min}°C`
                    : `Target ${settings.temp_min}–${settings.temp_max} °C`
            }
          />
          <StatCard
            icon={Droplets}
            label="Humidity"
            value={humidity != null ? humidity.toFixed(1) : "--"}
            unit="%"
            tone={humidityOut ? "warning" : "info"}
            hint={
              humidityOut
                ? `Outside ${settings.humidity_min}–${settings.humidity_max}% band`
                : `Target ${settings.humidity_min}–${settings.humidity_max}%`
            }
          />
          <StatCard
            icon={CloudRain}
            label="Rain sensor"
            value={latest ? String(latest.rain_value) : "--"}
            unit="adc"
            tone={wet ? "warning" : "default"}
            hint={wet ? "Water detected — white LED on" : `Dry above ${settings.rain_threshold} adc`}
          />
          <StatCard
            icon={ShieldCheck}
            label="Perimeter"
            value={latest?.motion_detected ? "MOTION" : "CLEAR"}
            tone={motion ? "critical" : "default"}
            hint={
              settings.motion_alerts_enabled
                ? motion
                  ? "PIR triggered — buzzer active"
                  : "PIR idle"
                : "Intrusion alerts muted"
            }
          />
        </section>

        <ClimateChart readings={readings} settings={settings} />

        <section className="grid gap-4 lg:grid-cols-3">
          <RainTrendChart readings={readings} settings={settings} />
          <HourlyAverageChart readings={readings} />
          <ComfortGauge readings={readings} settings={settings} />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="panel grid grid-cols-3 gap-4 p-5">
            <Metric label="Temp min" value={tempStats ? `${tempStats.min.toFixed(1)}°` : "--"} />
            <Metric label="Temp avg" value={tempStats ? `${tempStats.avg.toFixed(1)}°` : "--"} />
            <Metric label="Temp max" value={tempStats ? `${tempStats.max.toFixed(1)}°` : "--"} />
          </div>
          <div className="panel grid grid-cols-3 gap-4 p-5">
            <Metric label="Hum min" value={humStats ? `${humStats.min.toFixed(0)}%` : "--"} />
            <Metric label="Hum avg" value={humStats ? `${humStats.avg.toFixed(0)}%` : "--"} />
            <Metric label="Hum max" value={humStats ? `${humStats.max.toFixed(0)}%` : "--"} />
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <EventPanel
            title="Intruder detection"
            subtitle="PIR motion events"
            active={motion}
            activeLabel="Motion"
            idleLabel="Secure"
            tone="critical"
            readings={readings}
            valueOf={(r) => (r.motion_detected ? 1 : 0.18)}
            triggeredOf={(r) => r.motion_detected}
          />
          <EventPanel
            title="Water spillage"
            subtitle="Rain module analog reading"
            active={wet}
            activeLabel="Wet"
            idleLabel="Dry"
            tone="warning"
            readings={readings}
            valueOf={(r) => 4095 - r.rain_value}
            triggeredOf={(r) => r.rain_value < settings.rain_threshold}
          />
          <EventPanel
            title="Heat / fire risk"
            subtitle={`Temperature above ${settings.heat_risk_temp} °C`}
            active={heatRisk}
            activeLabel="Overheat"
            idleLabel="Normal"
            tone="critical"
            readings={readings}
            valueOf={(r) => r.temperature ?? 0}
            triggeredOf={(r) => (r.temperature ?? 0) > settings.heat_risk_temp}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <AlertsFeed readings={readings} settings={settings} />

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Device endpoint</h2>
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Point the ESP32 sketch at this URL. Each packet must carry the device key header.
            </p>
            <div className="mt-4 space-y-3 font-mono text-[12px]">
              <div className="rounded-lg border border-border bg-secondary/60 px-3 py-2">
                <span className="text-muted-foreground">POST </span>
                /api/public/greenhouse_data
              </div>
              <div className="rounded-lg border border-border bg-secondary/60 px-3 py-2">
                <span className="text-muted-foreground">Header </span>
                X-Device-Key
              </div>
              <div className="rounded-lg border border-border bg-secondary/60 px-3 py-2 leading-relaxed">
                {`{ "temperature": 27.4, "humidity": 61, "rain": 3400, "motion": 0 }`}
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Thresholds used by the dashboard live in{" "}
              <Link to="/settings" className="text-primary underline-offset-4 hover:underline">
                Settings
              </Link>
              .
            </p>
          </div>
        </section>

        {isLoading ? (
          <p className="text-center text-sm text-muted-foreground">Loading telemetry…</p>
        ) : null}
      </main>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold">{value}</p>
    </div>
  );
}
