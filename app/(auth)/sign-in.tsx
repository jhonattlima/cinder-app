import { useState } from 'react';
import { Button, Text, View } from 'react-native';
import { signInWithGoogle } from '../../src/features/auth/google-oauth';
import { getPublicSupabaseConfig } from '../../src/lib/env';

export default function SignIn() {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = Boolean(getPublicSupabaseConfig());
  async function enter() { setLoading(true); const result = await signInWithGoogle(); setLoading(false); if (!result.ok) setMessage(result.message); }
  return <View style={{ flex: 1, justifyContent: 'center', gap: 16, padding: 24 }}><Text style={{ fontSize: 28 }}>C-Inder</Text><Text>Encontre oportunidades locais sem publicar sua coleção.</Text>{!configured && <Text>Adicione as variáveis públicas do Supabase ao arquivo .env local para configurar este build.</Text>}<Button title={loading ? 'Abrindo Google…' : 'Entrar com Google'} disabled={!configured || loading} onPress={enter} />{message && <Text>{message}</Text>}</View>;
}
