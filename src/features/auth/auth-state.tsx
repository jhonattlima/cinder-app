import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { supabase } from '../../lib/supabase';

export type AuthRoute = '/(auth)/sign-in' | '/(app)/onboarding' | '/(app)/settings' | '/(app)/home';

export function routeForSession(session: Session | null, requestedRoute?: AuthRoute, onboardingComplete = false): AuthRoute {
  if (!session) return '/(auth)/sign-in';
  if (!onboardingComplete) return '/(app)/onboarding';
  return requestedRoute === '/(app)/settings' ? requestedRoute : '/(app)/home';
}

type AuthState = {
  ready: boolean;
  session: Session | null;
  onboarding: 'loading' | 'complete' | 'incomplete' | 'error';
  refreshOnboarding: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [onboarding, setOnboarding] = useState<AuthState['onboarding']>('loading');
  const [onboardingUserId, setOnboardingUserId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    if (!session || !supabase) {
      setOnboarding('loading');
      return () => { active = false; };
    }
    setOnboarding('loading');
    setOnboardingUserId(session.user.id);
    const client = supabase;
    void (async () => {
      try {
        const { data, error } = await client.rpc('get_my_onboarding_status');
        if (active) setOnboarding(error || !data?.[0] ? 'error' : data[0].onboarding_complete ? 'complete' : 'incomplete');
      } catch {
        if (active) setOnboarding('error');
      }
    })();
    return () => { active = false; };
  }, [session?.user.id, refresh]);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setReady(true);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setReady(true);
      }
    }).catch(() => {
      if (active) {
        setSession(null);
        setReady(true);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthState>(() => ({
    ready,
    session,
    onboarding: session && onboardingUserId !== session.user.id ? 'loading' : onboarding,
    refreshOnboarding() { setRefresh((value) => value + 1); },
    async signOut() {
      // Clear rendered private state before the remote storage operation resolves.
      setSession(null);
      if (supabase) await supabase.auth.signOut();
    },
  }), [ready, session, onboarding, onboardingUserId]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
