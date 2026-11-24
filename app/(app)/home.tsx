import { Button, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/features/auth/auth-state';

export default function Home() {
  const { signOut } = useAuth();
  return <View style={{ flex: 1, gap: 12, padding: 24 }}>
    <Text style={{ fontSize: 24 }}>C-Inder</Text>
    <Text>Seu cadastro está pronto.</Text>
    <Button title="Preferências de descoberta" onPress={() => router.push('/(app)/settings')} />
    <Button title="Sair" onPress={() => void signOut()} />
  </View>;
}
