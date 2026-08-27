import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ThemeToggle } from "@/components/greenhouse/ThemeToggle";
import { DEFAULT_SETTINGS, useSettings, useUpdateSettings, type Settings } from "@/lib/settings";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Thresholds & Settings — SGMIS Greenhouse" },
      {
        name: "description",
        content:
          "Configure temperature, humidity, rain and heat-risk thresholds for the SGMIS greenhouse monitoring dashboard.",
      },
      { property: "og:title", content: "Thresholds & Settings — SGMIS Greenhouse" },
      {
        property: "og:description",
        content: "Tune alert thresholds and dashboard behaviour for your ESP32 greenhouse node.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

type FormState = Omit<Settings, "id" | "updated_at">;

const toForm = (s: Settings): FormState => ({
  temp_max: s.temp_max,
  temp_min: s.temp_min,
  humidity_max: s.humidity_max,
  humidity_min: s.humidity_min,
  rain_threshold: s.rain_threshold,
  heat_risk_temp: s.heat_risk_temp,
  motion_alerts_enabled: s.motion_alerts_enabled,
  poll_interval_ms: s.poll_interval_ms,
});

function NumberField({
  id,
  label,
  hint,
  unit,
  value,
  step = 1,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  unit: string;
  value: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
        />
        <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{unit}</span>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function SettingsPage() {
  const { data, isLoading, isError } = useSettings();
  const update = useUpdateSettings();
  const [form, setForm] = useState<FormState>(toForm(DEFAULT_SETTINGS));

  useEffect(() => {
    if (data) setForm(toForm(data));
  }, [data]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    if (!Object.values(form).every((v) => typeof v !== "number" || Number.isFinite(v)))
      return "All fields need a numeric value.";
    if (form.temp_min >= form.temp_max) return "Minimum temperature must be below the maximum.";
    if (form.heat_risk_temp <= form.temp_max)
      return "Heat-risk temperature must be above the maximum temperature.";
    if (form.humidity_min >= form.humidity_max) return "Minimum humidity must be below the maximum.";
    if (form.rain_threshold < 0 || form.rain_threshold > 4095)
      return "Rain threshold must be between 0 and 4095.";
    if (form.poll_interval_ms < 1000) return "Refresh interval must be at least 1000 ms.";
    return null;
  };

  const onSave = async () => {
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      await update.mutateAsync(form);
      toast.success("Thresholds saved — dashboard is now using them.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save settings.");
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
          <h1 className="font-display text-lg font-semibold">Settings</h1>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {isError ? (
          <p className="panel p-4 text-sm text-destructive">
            Could not load saved settings — showing defaults.
          </p>
        ) : null}

        <section className="panel space-y-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Alert thresholds</h2>
            <p className="text-xs text-muted-foreground">
              Stored in the backend and applied live to the dashboard alerts and charts.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <NumberField
              id="temp_min"
              label="Minimum temperature"
              hint="Below this, a cold warning is raised."
              unit="°C"
              step={0.5}
              value={form.temp_min}
              onChange={(v) => set("temp_min", v)}
            />
            <NumberField
              id="temp_max"
              label="Maximum temperature"
              hint="Above this, a heat warning is raised."
              unit="°C"
              step={0.5}
              value={form.temp_max}
              onChange={(v) => set("temp_max", v)}
            />
            <NumberField
              id="heat_risk_temp"
              label="Heat / fire risk temperature"
              hint="Critical alert level — must exceed the maximum temperature."
              unit="°C"
              step={0.5}
              value={form.heat_risk_temp}
              onChange={(v) => set("heat_risk_temp", v)}
            />
            <NumberField
              id="rain_threshold"
              label="Rain sensor threshold"
              hint="ADC reading below this counts as wet (0–4095)."
              unit="adc"
              value={form.rain_threshold}
              onChange={(v) => set("rain_threshold", v)}
            />
            <NumberField
              id="humidity_min"
              label="Minimum humidity"
              hint="Below this, the air is too dry."
              unit="%"
              value={form.humidity_min}
              onChange={(v) => set("humidity_min", v)}
            />
            <NumberField
              id="humidity_max"
              label="Maximum humidity"
              hint="Above this, mould risk rises."
              unit="%"
              value={form.humidity_max}
              onChange={(v) => set("humidity_max", v)}
            />
          </div>
        </section>

        <section className="panel space-y-5 p-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Dashboard behaviour</h2>
            <p className="text-xs text-muted-foreground">Live refresh rate and intrusion alerts.</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <NumberField
              id="poll_interval_ms"
              label="Refresh interval"
              hint="How often the dashboard polls for new telemetry (min 1000)."
              unit="ms"
              step={500}
              value={form.poll_interval_ms}
              onChange={(v) => set("poll_interval_ms", v)}
            />
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div>
                <Label htmlFor="motion">Intrusion alerts</Label>
                <p className="text-xs text-muted-foreground">Log PIR motion events as critical.</p>
              </div>
              <Switch
                id="motion"
                checked={form.motion_alerts_enabled}
                onCheckedChange={(v) => set("motion_alerts_enabled", v)}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button onClick={onSave} disabled={update.isPending || isLoading}>
            <Save className="h-4 w-4" />
            {update.isPending ? "Saving…" : "Save settings"}
          </Button>
          <Button
            variant="outline"
            onClick={() => setForm(toForm(DEFAULT_SETTINGS))}
            disabled={update.isPending}
          >
            <RotateCcw className="h-4 w-4" />
            Reset to defaults
          </Button>
        </div>
      </main>
    </div>
  );
}
