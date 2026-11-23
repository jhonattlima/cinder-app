import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '../../lib/supabase';
import { isExpectedOAuthRedirect } from './redirect-validation';

WebBrowser.maybeCompleteAuthSession();

export type OAuthResult = { ok: true } | { ok: false; message: string };

export function oauthTokensFromRedirect(returnedUrl: string): { accessToken: string; refreshToken: string } | null {
  try {
    const returned = new URL(returnedUrl);
    const params = new URLSearchParams(returned.hash.startsWith('#') ? returned.hash.slice(1) : returned.search);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<OAuthResult> {
  if (!supabase) return { ok: false, message: 'Configure as chaves públicas do Supabase para entrar.' };
  const redirectTo = Linking.createURL('google-auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) return { ok: false, message: 'Não foi possível iniciar o login Google. Tente novamente.' };

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !isExpectedOAuthRedirect(result.url, redirectTo)) {
    return { ok: false, message: 'O login foi cancelado ou retornou para um endereço inválido.' };
  }
  const tokens = oauthTokensFromRedirect(result.url);
  if (!tokens) return { ok: false, message: 'O retorno do login não contém uma sessão válida.' };
  const { error: sessionError } = await supabase.auth.setSession({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken });
  return sessionError ? { ok: false, message: 'Não foi possível restaurar sua sessão.' } : { ok: true };
}
