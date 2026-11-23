import { Button, Text, View } from 'react-native';

import { useAuth } from '../../src/features/auth/auth-state';
import { ProfileForm } from '../../src/features/profile/profile-form';

export default function Settings() {
  const { signOut } = useAuth();
  return <View style={{ flex: 1, gap: 12, padding: 24 }}>
    <Text style={{ fontSize: 24 }}>Preferências de descoberta</Text>
    <ProfileForm />
    <Button title="Sair" onPress={() => void signOut()} />
  </View>;
}
