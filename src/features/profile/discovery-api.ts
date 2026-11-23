export type DiscoveryInput = {
  alias: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

import { supabase } from '../../lib/supabase';
import { validateDiscoveryInput } from './discovery-validation';

export { validateDiscoveryInput } from './discovery-validation';

export async function setMyProfile(alias: string): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!supabase) return { ok: false, message: 'Configure o Supabase antes de salvar.' };
  const { error } = await supabase.rpc('set_my_profile', { p_alias: alias.trim() });
  return error ? { ok: false, message: 'Não foi possível salvar o apelido.' } : { ok: true };
}

export async function setMyDiscoverySettings(input: Omit<DiscoveryInput, 'alias'>): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!supabase) return { ok: false, message: 'Configure o Supabase antes de salvar.' };
  const { error } = await supabase.rpc('set_my_discovery_settings', { p_latitude: input.latitude, p_longitude: input.longitude, p_radius_m: input.radiusMeters });
  return error ? { ok: false, message: 'Não foi possível salvar a descoberta.' } : { ok: true };
}

export async function saveMyDiscovery(input: DiscoveryInput): Promise<{ ok: true } | { ok: false; message: string }> {
  const valid = validateDiscoveryInput(input);
  if (!valid.ok) return { ok: false, message: valid.message ?? 'Dados inválidos.' };
  const profile = await setMyProfile(input.alias);
  if (!profile.ok) return profile;
  return setMyDiscoverySettings(input);
}
