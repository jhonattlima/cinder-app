import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '../../lib/supabase';
import { isExpectedOAuthRedirect } from './redirect-validation';

WebBrowser.maybeCompleteAuthSession();

export type OAuthResult = { ok: true } | { ok: false; message: string };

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
  const returned = new URL(result.url);
  const accessToken = returned.searchParams.get('access_token');
  const refreshToken = returned.searchParams.get('refresh_token');
  if (!accessToken || !refreshToken) return { ok: false, message: 'O retorno do login não contém uma sessão válida.' };
  const { error: sessionError } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  return sessionError ? { ok: false, message: 'Não foi possível restaurar sua sessão.' } : { ok: true };
}
