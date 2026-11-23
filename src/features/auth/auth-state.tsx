import type { Session } from '@supabase/supabase-js';

export type AuthRoute = '/(auth)/sign-in' | '/(app)/onboarding' | '/(app)/settings';

export function routeForSession(_session: Session | null, _requestedRoute?: AuthRoute): AuthRoute {
  return '/(auth)/sign-in';
}
