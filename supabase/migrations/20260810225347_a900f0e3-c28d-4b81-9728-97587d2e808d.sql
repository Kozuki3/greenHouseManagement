CREATE TABLE public.greenhouse_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id TEXT NOT NULL DEFAULT 'esp32-greenhouse-01',
  temperature DOUBLE PRECISION,
  humidity DOUBLE PRECISION,
  rain_value INTEGER NOT NULL DEFAULT 4095,
  rain_detected BOOLEAN NOT NULL DEFAULT false,
  motion_detected BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX greenhouse_readings_created_at_idx ON public.greenhouse_readings (created_at DESC);

GRANT SELECT ON public.greenhouse_readings TO anon;
GRANT SELECT ON public.greenhouse_readings TO authenticated;
GRANT ALL ON public.greenhouse_readings TO service_role;

ALTER TABLE public.greenhouse_readings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Readings are publicly viewable"
  ON public.greenhouse_readings
  FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.greenhouse_readings (temperature, humidity, rain_value, rain_detected, motion_detected, created_at)
SELECT
  26 + 9 * sin(g / 4.0),
  55 + 12 * cos(g / 5.0),
  CASE WHEN g % 9 = 0 THEN 1200 ELSE 3400 END,
  (g % 9 = 0),
  (g % 7 = 0),
  now() - (make_interval(mins => (30 - g) * 3))
FROM generate_series(1, 30) AS g;