import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";

export type Reading = {
  id: string;
  device_id: string;
  temperature: number | null;
  humidity: number | null;
  rain_value: number;
  rain_detected: boolean;
  motion_detected: boolean;
  created_at: string;
};

export const READING_LIMIT = 120;

export function useReadings(pollMs: number = DEFAULT_SETTINGS.poll_interval_ms) {
  return useQuery({
    queryKey: ["greenhouse-readings"],
    refetchInterval: Math.max(1000, pollMs),
    queryFn: async (): Promise<Reading[]> => {
      const { data, error } = await supabase
        .from("greenhouse_readings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(READING_LIMIT);
      if (error) throw error;
      return ((data ?? []) as Reading[]).slice().reverse();
    },
  });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export type AlertLevel = "critical" | "warning" | "ok";

export type AlertEvent = {
  id: string;
  level: AlertLevel;
  label: string;
  detail: string;
  at: string;
};

export function alertsFor(readings: Reading[], settings: Settings = DEFAULT_SETTINGS) {
  const events: AlertEvent[] = [];
  for (const r of readings.slice().reverse()) {
    if (r.motion_detected && settings.motion_alerts_enabled) {
      events.push({
        id: `${r.id}-motion`,
        level: "critical",
        label: "Intruder motion detected",
        detail: "PIR sensor triggered — buzzer and red beacon active",
        at: r.created_at,
      });
    }
    if (r.temperature != null && r.temperature > settings.heat_risk_temp) {
      events.push({
        id: `${r.id}-heat`,
        level: "critical",
        label: "Heat / fire risk",
        detail: `Temperature at ${r.temperature.toFixed(1)}°C (risk limit ${settings.heat_risk_temp}°C)`,
        at: r.created_at,
      });
    } else if (r.temperature != null && r.temperature > settings.temp_max) {
      events.push({
        id: `${r.id}-temp`,
        level: "warning",
        label: "Temperature above target",
        detail: `Temperature at ${r.temperature.toFixed(1)}°C (limit ${settings.temp_max}°C)`,
        at: r.created_at,
      });
    } else if (r.temperature != null && r.temperature < settings.temp_min) {
      events.push({
        id: `${r.id}-cold`,
        level: "warning",
        label: "Temperature below target",
        detail: `Temperature at ${r.temperature.toFixed(1)}°C (min ${settings.temp_min}°C)`,
        at: r.created_at,
      });
    }
    if (r.humidity != null && r.humidity > settings.humidity_max) {
      events.push({
        id: `${r.id}-hum-high`,
        level: "warning",
        label: "Humidity above target",
        detail: `Humidity at ${r.humidity.toFixed(1)}% (limit ${settings.humidity_max}%)`,
        at: r.created_at,
      });
    } else if (r.humidity != null && r.humidity < settings.humidity_min) {
      events.push({
        id: `${r.id}-hum-low`,
        level: "warning",
        label: "Humidity below target",
        detail: `Humidity at ${r.humidity.toFixed(1)}% (min ${settings.humidity_min}%)`,
        at: r.created_at,
      });
    }
    if (r.rain_value < settings.rain_threshold) {
      events.push({
        id: `${r.id}-rain`,
        level: "warning",
        label: "Rain / water spillage",
        detail: `Rain sensor reading ${r.rain_value} (threshold ${settings.rain_threshold})`,
        at: r.created_at,
      });
    }
  }
  return events.slice(0, 14);
}

export type Stats = {
  min: number;
  max: number;
  avg: number;
  last: number | null;
  trend: number;
};

export function statsFor(readings: Reading[], pick: (r: Reading) => number | null): Stats | null {
  const values = readings.map(pick).filter((v): v is number => v != null && Number.isFinite(v));
  if (values.length === 0) return null;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const half = Math.max(1, Math.floor(values.length / 2));
  const firstHalf = values.slice(0, half);
  const secondHalf = values.slice(-half);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg,
    last: values[values.length - 1] ?? null,
    trend: mean(secondHalf) - mean(firstHalf),
  };
}
