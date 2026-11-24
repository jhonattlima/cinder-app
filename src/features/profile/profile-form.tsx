import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { saveMyDiscovery } from './discovery-api';
import { requestOneTimeApproximatePoint } from '../location/foreground-location';

const DEFAULT_RADIUS_METERS = 5000;

export function validateProfileFields(fields: { alias: string }): Record<string, string> {
  const alias = fields.alias.trim();
  return alias.length < 3 || alias.length > 30
    ? { alias: 'Use um apelido entre 3 e 30 caracteres.' }
    : {};
}

type ProfileFormProps = { onSaved?: () => void };

export function ProfileForm({ onSaved }: ProfileFormProps) {
  const [alias, setAlias] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const nextErrors = validateProfileFields({ alias });
    setErrors(nextErrors);
    setMessage(null);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    try {
      const location = await requestOneTimeApproximatePoint();
      if (!location.ok) {
        setMessage(location.message);
        return;
      }
      const result = await saveMyDiscovery({
        alias,
        ...location.point,
        radiusMeters: DEFAULT_RADIUS_METERS,
      });
      if (result.ok) {
        setMessage('Preferências salvas. Sua localização aproximada continua privada.');
        onSaved?.();
      } else {
        setMessage(result.message);
      }
    } catch {
      setMessage('Não foi possível salvar suas preferências. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return <View style={{ gap: 10 }}>
    <Text>Escolha um apelido e permita o uso da sua localização aproximada para encontrar jogadores próximos. Ela não será exibida a outros jogadores, e não rastreamos seus movimentos.</Text>
    <TextInput accessibilityLabel="Apelido" placeholder="Apelido" value={alias} onChangeText={setAlias} />
    {errors.alias && <Text>{errors.alias}</Text>}
    <Button title={saving ? 'Salvando…' : 'Permitir localização e salvar'} disabled={saving} onPress={() => void save()} />
    {message && <Text accessibilityRole="alert">{message}</Text>}
  </View>;
}
