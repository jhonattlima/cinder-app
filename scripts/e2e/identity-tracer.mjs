import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const status = JSON.parse(execFileSync('npx', ['supabase', 'status', '--output', 'json'], { encoding: 'utf8' }));
const url = status.API_URL ?? status.api_url;
const key = status.ANON_KEY ?? status.anon_key;
if (!url || !key) throw new Error('Supabase local não está em execução. Rode npm run supabase:start primeiro.');

async function sessionFor(label) {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = `${label}-${crypto.randomUUID()}@example.test`;
  const password = 'Synthetic-local-password-123!';
  const { error: signUpError } = await client.auth.signUp({ email, password });
  if (signUpError) throw signUpError;
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return client;
}

const owner = await sessionFor('owner');
const other = await sessionFor('other');
const profile = await owner.rpc('set_my_profile', { p_alias: 'Naya' });
if (profile.error || profile.data?.[0]?.alias !== 'Naya' || Object.keys(profile.data[0]).some((key) => /point|radius|lat|lon/i.test(key))) throw new Error('Contrato seguro de perfil falhou.');
const discovery = await owner.rpc('set_my_discovery_settings', { p_latitude: -23.55, p_longitude: -46.63, p_radius_m: 5000 });
if (discovery.error || discovery.data?.[0]?.discovery_configured !== true || Object.keys(discovery.data[0]).some((key) => /point|radius|lat|lon/i.test(key))) throw new Error('Contrato seguro de descoberta falhou.');
const otherWrite = await other.rpc('set_my_profile', { p_alias: 'Jund' });
if (otherWrite.error || otherWrite.data?.[0]?.id === profile.data?.[0]?.id) throw new Error('Um segundo usuário alterou ou observou o perfil do primeiro.');
const directRead = await other.schema('private').from('discovery_settings').select('*');
if (!directRead.error && directRead.data?.length) throw new Error('Configuração privada ficou legível para outro usuário.');
console.log('identity tracer passed: owner-derived RPCs preserve private discovery data');
