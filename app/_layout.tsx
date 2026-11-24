import { useEffect } from 'react';
import { ActivityIndicator, Button, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';

import { AuthProvider, routeForSession, useAuth, type AuthRoute } from '../src/features/auth/auth-state';

export default function RootLayout() {
  return <AuthProvider><RouteGuard /></AuthProvider>;
}

function RouteGuard() {
  const { ready, session, onboarding, refreshOnboarding, signOut } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!ready || (!session && segments[0] === 'google-auth') || (session && (onboarding === 'loading' || onboarding === 'error'))) return;
    const requested = `/${segments.join('/')}` as AuthRoute;
    const destination = routeForSession(session, requested, onboarding === 'complete');
    if (destination !== requested) router.replace(destination);
  }, [ready, session, onboarding, segments, router]);

  if (!ready) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  if (session && onboarding === 'loading') return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  if (session && onboarding === 'error') return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}><Text>Não foi possível verificar seu cadastro. Confira sua conexão e tente novamente.</Text><Button title="Tentar novamente" onPress={refreshOnboarding} /><Button title="Sair" onPress={() => void signOut()} /></View>;
  return <Stack screenOptions={{ headerShown: false }} />;
}
