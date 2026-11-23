import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { supabase } from '../../lib/supabase';

export type AuthRoute = '/(auth)/sign-in' | '/(app)/onboarding' | '/(app)/settings';

export function routeForSession(session: Session | null, requestedRoute?: AuthRoute): AuthRoute {
  if (!session) return '/(auth)/sign-in';
  return requestedRoute?.startsWith('/(app)/') ? requestedRoute : '/(app)/onboarding';
}

type AuthState = {
  ready: boolean;
  session: Session | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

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
    async signOut() {
      // Clear rendered private state before the remote storage operation resolves.
      setSession(null);
      if (supabase) await supabase.auth.signOut();
    },
  }), [ready, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
