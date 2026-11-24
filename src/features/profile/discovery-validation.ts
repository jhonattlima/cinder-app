import type { DiscoveryInput } from './discovery-api';

export function validateDiscoveryInput(input: DiscoveryInput): { ok: boolean; message?: string } {
  if (input.alias.trim().length < 3 || input.alias.trim().length > 30) return { ok: false, message: 'Use um apelido entre 3 e 30 caracteres.' };
  if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90 || !Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) return { ok: false, message: 'Informe um ponto aproximado válido.' };
  if (!Number.isInteger(input.radiusMeters) || input.radiusMeters < 1000 || input.radiusMeters > 100_000 || (input.radiusMeters !== 1000 && input.radiusMeters % 5000 !== 0)) return { ok: false, message: 'Escolha um raio entre 1 e 100 km.' };
  return { ok: true };
}
