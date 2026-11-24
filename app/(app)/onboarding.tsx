import { Button, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/features/auth/auth-state';
import { ProfileForm } from '../../src/features/profile/profile-form';

export default function Onboarding() {
  const { signOut, refreshOnboarding } = useAuth();
  async function leave() { await signOut(); }
  return <View style={{ flex: 1, gap: 12, padding: 24 }}><Text style={{ fontSize: 24 }}>Sua descoberta</Text><ProfileForm onSaved={() => { refreshOnboarding(); router.replace('/(app)/home'); }} /><Button title="Sair" onPress={leave} /></View>;
}
