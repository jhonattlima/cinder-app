import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { saveMyDiscovery } from './discovery-api';

export type ProfileFields = {
  alias: string;
  latitude: string;
  longitude: string;
  radiusMeters: string;
};

export function validateProfileFields(fields: ProfileFields): Record<string, string> {
  const errors: Record<string, string> = {};
  const alias = fields.alias.trim();
  const radius = Number(fields.radiusMeters);
  const latitude = Number(fields.latitude);
  const longitude = Number(fields.longitude);
  if (alias.length < 3 || alias.length > 30) errors.alias = 'Use um apelido entre 3 e 30 caracteres.';
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) errors.point = 'Informe um ponto aproximado válido.';
  if (!Number.isInteger(radius) || radius < 500 || radius > 50_000) errors.radiusMeters = 'Escolha um raio entre 500 m e 50 km.';
  return errors;
}

type ProfileFormProps = {
  onSaved?: () => void;
  onLocationAssist?: () => void;
  locationMessage?: string | null;
};

export function ProfileForm({ onSaved, onLocationAssist, locationMessage }: ProfileFormProps) {
  const [fields, setFields] = useState<ProfileFields>({ alias: '', latitude: '', longitude: '', radiusMeters: '5000' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const setField = (key: keyof ProfileFields, value: string) => setFields((current) => ({ ...current, [key]: value }));

  async function save() {
    const nextErrors = validateProfileFields(fields);
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    const result = await saveMyDiscovery({
      alias: fields.alias,
      latitude: Number(fields.latitude),
      longitude: Number(fields.longitude),
      radiusMeters: Number(fields.radiusMeters),
    });
    setSaving(false);
    if (result.ok) {
      setMessage('Preferências salvas. Seu ponto aproximado continua privado.');
      onSaved?.();
    } else {
      setMessage(result.message);
    }
  }

  return <View style={{ gap: 10 }}>
    <Text>Informe um ponto aproximado manualmente. Sua coordenada e raio nunca são exibidos a outros jogadores.</Text>
    <TextInput accessibilityLabel="Apelido" placeholder="Apelido" value={fields.alias} onChangeText={(value) => setField('alias', value)} />
    {errors.alias && <Text>{errors.alias}</Text>}
    <TextInput accessibilityLabel="Latitude aproximada" placeholder="Latitude aproximada" inputMode="decimal" value={fields.latitude} onChangeText={(value) => setField('latitude', value)} />
    <TextInput accessibilityLabel="Longitude aproximada" placeholder="Longitude aproximada" inputMode="decimal" value={fields.longitude} onChangeText={(value) => setField('longitude', value)} />
    {errors.point && <Text>{errors.point}</Text>}
    <TextInput accessibilityLabel="Raio em metros" placeholder="Raio em metros" inputMode="numeric" value={fields.radiusMeters} onChangeText={(value) => setField('radiusMeters', value)} />
    {errors.radiusMeters && <Text>{errors.radiusMeters}</Text>}
    {onLocationAssist && <Button title="Usar minha localização aproximada" onPress={onLocationAssist} />}
    {locationMessage && <Text>{locationMessage}</Text>}
    <Button title={saving ? 'Salvando…' : 'Salvar preferências'} disabled={saving} onPress={save} />
    {message && <Text>{message}</Text>}
  </View>;
}
