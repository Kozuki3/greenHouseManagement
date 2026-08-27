CREATE TABLE public.greenhouse_settings (
  id text PRIMARY KEY DEFAULT 'default',
  temp_max numeric NOT NULL DEFAULT 35,
  temp_min numeric NOT NULL DEFAULT 10,
  humidity_max numeric NOT NULL DEFAULT 85,
  humidity_min numeric NOT NULL DEFAULT 35,
  rain_threshold integer NOT NULL DEFAULT 2000,
  heat_risk_temp numeric NOT NULL DEFAULT 40,
  motion_alerts_enabled boolean NOT NULL DEFAULT true,
  poll_interval_ms integer NOT NULL DEFAULT 3000,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 'default')
);

GRANT SELECT, UPDATE ON public.greenhouse_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.greenhouse_settings TO authenticated;
GRANT ALL ON public.greenhouse_settings TO service_role;

ALTER TABLE public.greenhouse_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read greenhouse settings"
  ON public.greenhouse_settings FOR SELECT USING (true);

CREATE POLICY "Anyone can update greenhouse settings"
  ON public.greenhouse_settings FOR UPDATE USING (true) WITH CHECK (true);

INSERT INTO public.greenhouse_settings (id) VALUES ('default');