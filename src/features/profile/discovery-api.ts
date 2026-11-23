export type DiscoveryInput = {
  alias: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

import { supabase } from '../../lib/supabase';
import { validateDiscoveryInput } from './discovery-validation';

export { validateDiscoveryInput } from './discovery-validation';

export async function saveMyDiscovery(input: DiscoveryInput): Promise<{ ok: true } | { ok: false; message: string }> {
  const valid = validateDiscoveryInput(input);
  if (!valid.ok) return { ok: false, message: valid.message ?? 'Dados inválidos.' };
  if (!supabase) return { ok: false, message: 'Configure o Supabase antes de salvar.' };
  const profile = await supabase.rpc('set_my_profile', { p_alias: input.alias.trim() });
  if (profile.error) return { ok: false, message: 'Não foi possível salvar o apelido.' };
  const discovery = await supabase.rpc('set_my_discovery_settings', { p_latitude: input.latitude, p_longitude: input.longitude, p_radius_m: input.radiusMeters });
  return discovery.error ? { ok: false, message: 'Não foi possível salvar a descoberta.' } : { ok: true };
}
