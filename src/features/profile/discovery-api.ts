export type DiscoveryInput = {
  alias: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export function validateDiscoveryInput(_input: DiscoveryInput): { ok: boolean } {
  return { ok: false };
}
