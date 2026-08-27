import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Settings = {
  id: string;
  temp_max: number;
  temp_min: number;
  humidity_max: number;
  humidity_min: number;
  rain_threshold: number;
  heat_risk_temp: number;
  motion_alerts_enabled: boolean;
  poll_interval_ms: number;
  updated_at: string;
};

export const DEFAULT_SETTINGS: Settings = {
  id: "default",
  temp_max: 35,
  temp_min: 10,
  humidity_max: 85,
  humidity_min: 35,
  rain_threshold: 2000,
  heat_risk_temp: 40,
  motion_alerts_enabled: true,
  poll_interval_ms: 3000,
  updated_at: new Date(0).toISOString(),
};

export const settingsQueryKey = ["greenhouse-settings"] as const;

export function useSettings() {
  return useQuery({
    queryKey: settingsQueryKey,
    staleTime: 15_000,
    queryFn: async (): Promise<Settings> => {
      const { data, error } = await supabase
        .from("greenhouse_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();
      if (error) throw error;
      if (!data) return DEFAULT_SETTINGS;
      return {
        ...DEFAULT_SETTINGS,
        ...data,
        temp_max: Number(data.temp_max),
        temp_min: Number(data.temp_min),
        humidity_max: Number(data.humidity_max),
        humidity_min: Number(data.humidity_min),
        rain_threshold: Number(data.rain_threshold),
        heat_risk_temp: Number(data.heat_risk_temp),
      };
    },
  });
}

export type SettingsPatch = Partial<Omit<Settings, "id" | "updated_at">>;

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: SettingsPatch) => {
      const { data, error } = await supabase
        .from("greenhouse_settings")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", "default")
        .select()
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsQueryKey });
    },
  });
}
