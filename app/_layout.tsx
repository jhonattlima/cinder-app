import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';

import { AuthProvider, routeForSession, useAuth, type AuthRoute } from '../src/features/auth/auth-state';

export default function RootLayout() {
  return <AuthProvider><RouteGuard /></AuthProvider>;
}

function RouteGuard() {
  const { ready, session } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!ready) return;
    const requested = `/${segments.join('/')}` as AuthRoute;
    const destination = routeForSession(session, requested);
    if (destination !== requested) router.replace(destination);
  }, [ready, session, segments, router]);

  if (!ready) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  return <Stack screenOptions={{ headerShown: false }} />;
}
