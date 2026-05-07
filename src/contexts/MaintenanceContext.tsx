import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface MaintenanceSettings {
  id: string;
  enabled: boolean;
  start_at: string | null;
  end_at: string | null;
  message: string | null;
}

interface MaintenanceContextType {
  settings: MaintenanceSettings | null;
  isActive: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
}

const MaintenanceContext = createContext<MaintenanceContextType | undefined>(undefined);

const computeActive = (s: MaintenanceSettings | null): boolean => {
  if (!s) return false;
  const now = new Date();
  if (s.enabled) return true;
  if (s.start_at && s.end_at) {
    const start = new Date(s.start_at);
    const end = new Date(s.end_at);
    return now >= start && now <= end;
  }
  return false;
};

export const MaintenanceProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<MaintenanceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  const fetchSettings = async () => {
    const { data } = await supabase
      .from("maintenance_settings")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setSettings(data as MaintenanceSettings | null);
    setLoading(false);
  };

  useEffect(() => {
    fetchSettings();
    const channel = supabase
      .channel("maintenance_settings_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "maintenance_settings" },
        () => fetchSettings(),
      )
      .subscribe();

    // Re-evaluate isActive every 30s for scheduled windows
    const interval = setInterval(() => setTick((t) => t + 1), 30000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  return (
    <MaintenanceContext.Provider
      value={{
        settings,
        isActive: computeActive(settings),
        loading,
        refresh: fetchSettings,
      }}
    >
      {children}
    </MaintenanceContext.Provider>
  );
};

export const useMaintenance = () => {
  const ctx = useContext(MaintenanceContext);
  if (!ctx) throw new Error("useMaintenance must be used within MaintenanceProvider");
  return ctx;
};
