import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { saveMyDiscovery } from '../../src/features/profile/discovery-api';
import { useAuth } from '../../src/features/auth/auth-state';

export default function Onboarding() {
  const { signOut } = useAuth();
  const [alias, setAlias] = useState(''); const [latitude, setLatitude] = useState(''); const [longitude, setLongitude] = useState(''); const [radius, setRadius] = useState('5000'); const [message, setMessage] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  async function save() { setSaving(true); const result = await saveMyDiscovery({ alias, latitude: Number(latitude), longitude: Number(longitude), radiusMeters: Number(radius) }); setSaving(false); setMessage(result.ok ? 'Preferências salvas.' : result.message); }
  async function leave() { await signOut(); }
  return <View style={{ flex: 1, gap: 12, padding: 24 }}><Text style={{ fontSize: 24 }}>Sua descoberta</Text><Text>Informe um ponto aproximado manualmente. Sua coordenada e raio nunca são exibidos a outros jogadores.</Text><TextInput placeholder="Apelido" value={alias} onChangeText={setAlias} /><TextInput placeholder="Latitude aproximada" inputMode="decimal" value={latitude} onChangeText={setLatitude} /><TextInput placeholder="Longitude aproximada" inputMode="decimal" value={longitude} onChangeText={setLongitude} /><TextInput placeholder="Raio em metros" inputMode="numeric" value={radius} onChangeText={setRadius} /><Button title={saving ? 'Salvando…' : 'Salvar'} disabled={saving} onPress={save} />{message && <Text>{message}</Text>}<Button title="Sair" onPress={leave} /></View>;
}
