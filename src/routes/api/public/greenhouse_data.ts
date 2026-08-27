import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Device-Key",
  "Access-Control-Max-Age": "86400",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });

const toNumber = (v: unknown) => (typeof v === "string" ? Number(v) : v);
const toBool = (v: unknown) => {
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") return ["1", "true", "yes", "on"].includes(v.toLowerCase());
  return v;
};


const payloadSchema = z.object({
  device_id: z.string().min(1).max(64).optional(),
  temperature: z.preprocess(toNumber, z.number().min(-50).max(150)).nullable().optional(),
  humidity: z.preprocess(toNumber, z.number().min(0).max(100)).nullable().optional(),
  rain: z.preprocess(toNumber, z.number().int().min(0).max(8191)).optional(),
  motion: z.preprocess(toBool, z.boolean()).optional(),
  key: z.string().optional(),
});

export const Route = createFileRoute("/api/public/greenhouse_data")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),

      POST: async ({ request }) => {
        const deviceKey = process.env["DEVICE_API_KEY"];

        let raw: Record<string, unknown> = {};
        const contentType = request.headers.get("content-type") ?? "";
        try {
          if (contentType.includes("application/json")) {
            raw = (await request.json()) as Record<string, unknown>;
          } else {
            const text = await request.text();
            raw = Object.fromEntries(new URLSearchParams(text));
          }
        } catch {
          return json({ error: "Invalid body" }, 400);
        }

        const parsed = payloadSchema.safeParse(raw);
        if (!parsed.success) {
          return json({ error: "Invalid payload", issues: parsed.error.issues }, 400);
        }
        const data = parsed.data;

        const providedKey = request.headers.get("x-device-key") ?? data.key ?? "";
        if (!deviceKey || providedKey !== deviceKey) {
          return json({ error: "Unauthorized device" }, 401);
        }

        const rainValue = data.rain ?? 4095;
        const temperature = Number.isFinite(data.temperature as number)
          ? (data.temperature as number)
          : null;
        const humidity = Number.isFinite(data.humidity as number)
          ? (data.humidity as number)
          : null;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("greenhouse_readings").insert({
          device_id: data.device_id ?? "esp32-greenhouse-01",
          temperature,
          humidity,
          rain_value: rainValue,
          rain_detected: rainValue < 2000,
          motion_detected: Boolean(data.motion),
        });

        if (error) {
          console.error("greenhouse_data insert failed", error.message);
          return json({ error: "Could not store reading" }, 500);
        }

        return json({ ok: true });
      },
    },
  },
});
