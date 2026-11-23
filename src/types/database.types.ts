export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
    Functions: {
      set_my_profile: { Args: { p_alias: string }; Returns: { id: string; alias: string }[] };
      set_my_discovery_settings: { Args: { p_latitude: number; p_longitude: number; p_radius_m: number }; Returns: { profile_id: string; discovery_configured: boolean }[] };
    };
  };
};
