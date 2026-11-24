import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

export default function GoogleAuthCallback() {
  const router = useRouter();
  useEffect(() => {
    const timeout = setTimeout(() => router.replace('/(auth)/sign-in'), 15000);
    return () => clearTimeout(timeout);
  }, [router]);
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 }}><ActivityIndicator /><Text>Concluindo login...</Text></View>;
}
