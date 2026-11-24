import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../../src/lib/supabase';

type SettingsData = { alias: string; radius_km: number; alias_change_available_at: string | null };
const distances = [1, ...Array.from({ length: 20 }, (_, i) => (i + 1) * 5)];

function DistanceSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, distances.indexOf(value));
  const update = (x: number) => { if (width > 0) onChange(distances[Math.max(0, Math.min(distances.length - 1, Math.round(x / width * (distances.length - 1))))]); };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => update(event.nativeEvent.locationX),
    onPanResponderMove: (event) => update(event.nativeEvent.locationX),
  }), [width, onChange]);
  return <View accessibilityRole="adjustable" accessibilityLabel="Alcance" accessibilityValue={{ min: 1, max: 100, now: value, text: `${value} quilômetros` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(event) => { const next = event.nativeEvent.actionName === 'increment' ? index + 1 : index - 1; onChange(distances[Math.max(0, Math.min(distances.length - 1, next))]); }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} {...responder.panHandlers} style={styles.sliderTouch}>
    <View pointerEvents="none" style={styles.track}><View style={[styles.trackFill, { width: `${index / (distances.length - 1) * 100}%` }]} /></View>
    <View pointerEvents="none" style={[styles.thumb, { left: `${index / (distances.length - 1) * 100}%` }]} />
  </View>;
}

export default function Settings() {
  const [saved, setSaved] = useState<SettingsData | null>(null);
  const [alias, setAlias] = useState('');
  const [radius, setRadius] = useState(5);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const changeRadius = useCallback((value: number) => { setRadius(value); setMessage(null); }, []);
  const load = useCallback(async () => {
    setLoading(true); setMessage(null);
    try {
      if (!supabase) throw new Error('missing client');
      const { data, error } = await supabase.rpc('get_my_settings');
      if (error || !data?.[0]) throw new Error('missing settings');
      setSaved(data[0]); setAlias(data[0].alias); setRadius(data[0].radius_km);
    } catch { setMessage('Não foi possível carregar suas configurações. Tente novamente.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const locked = Boolean(saved?.alias_change_available_at && new Date(saved.alias_change_available_at).getTime() > Date.now());
  const nextDate = saved?.alias_change_available_at ? new Date(saved.alias_change_available_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const dirty = Boolean(saved && (alias.trim() !== saved.alias || radius !== saved.radius_km));
  async function save() {
    if (!saved || !supabase || saving) return;
    if (alias.trim().length < 3 || alias.trim().length > 30) { setMessage('Use um nome ou apelido entre 3 e 30 caracteres.'); return; }
    setSaving(true); setMessage(null);
    try {
      const { data, error } = await supabase.rpc('update_my_settings', { p_alias: alias.trim(), p_radius_km: radius });
      if (error) { setMessage(error.code === 'P0001' ? 'Seu nome ou apelido só pode ser alterado a cada 30 dias.' : 'Não foi possível salvar. Tente novamente.'); return; }
      if (!data?.[0]) throw new Error('missing settings');
      setSaved(data[0]); setAlias(data[0].alias); setRadius(data[0].radius_km); setMessage('Configurações salvas.');
    } catch { setMessage('Não foi possível salvar. Tente novamente.'); }
    finally { setSaving(false); }
  }
  return <View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>Configurações</Text></View>
    {loading ? <ActivityIndicator style={styles.loader} color="#6d4bc3" /> : !saved ? <View style={styles.body}><Text style={styles.help}>{message}</Text><Pressable accessibilityRole="button" onPress={() => void load()} style={styles.save}><Text style={styles.saveText}>Tentar novamente</Text></Pressable></View> : <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <Text style={styles.intro}>Ajuste como você aparece e encontre jogadores perto de você.</Text>
      <View style={styles.card}><Text style={styles.section}>PERFIL</Text><Text style={styles.label}>Nome ou apelido</Text><TextInput accessibilityLabel="Nome ou apelido" value={alias} onChangeText={(value) => { setAlias(value); setMessage(null); }} editable={!locked && !saving} maxLength={30} style={[styles.input, locked && styles.inputDisabled]} /><Text style={styles.help}>{locked ? `Você poderá alterar novamente a partir de ${nextDate}.` : 'Você pode alterar seu nome ou apelido a cada 30 dias.'}</Text></View>
      <View style={styles.card}><Text style={styles.section}>DESCOBERTA</Text><View style={styles.rangeHeading}><Text style={styles.label}>Alcance</Text><Text style={styles.rangeValue}>{radius} km</Text></View><Text style={styles.help}>Distância máxima para encontrar jogadores.</Text><DistanceSlider value={radius} onChange={changeRadius} /><View style={styles.ends}><Text style={styles.help}>1 km</Text><Text style={styles.help}>100 km</Text></View></View>
      {message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !dirty || saving }} disabled={!dirty || saving} onPress={() => void save()} style={[styles.save, (!dirty || saving) && styles.saveDisabled]}><Text style={styles.saveText}>{saving ? 'Salvando…' : 'Salvar alterações'}</Text></Pressable>
    </ScrollView>}
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f7f7fb' }, header: { paddingTop: 42, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff' }, back: { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' }, backText: { fontSize: 38, lineHeight: 42, color: '#302459' }, headerTitle: { fontSize: 21, fontWeight: '800', color: '#241e38' }, loader: { flex: 1 }, body: { padding: 24, gap: 18, paddingBottom: 48 }, intro: { color: '#716c80', fontSize: 15, lineHeight: 22 }, card: { backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 10, borderWidth: 1, borderColor: '#efedf5' }, section: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, color: '#846fc3', marginBottom: 6 }, label: { color: '#2d273d', fontSize: 16, fontWeight: '700' }, input: { borderWidth: 1, borderColor: '#dfdbe9', borderRadius: 10, paddingHorizontal: 14, height: 50, color: '#2d273d', fontSize: 16 }, inputDisabled: { backgroundColor: '#f5f4f8', color: '#777183' }, help: { color: '#777183', fontSize: 13, lineHeight: 19 }, rangeHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, rangeValue: { color: '#6245b4', fontWeight: '800', fontSize: 19 }, sliderTouch: { height: 44, justifyContent: 'center', marginHorizontal: 10 }, track: { height: 6, borderRadius: 3, backgroundColor: '#e7e2f3' }, trackFill: { height: 6, borderRadius: 3, backgroundColor: '#7655c8' }, thumb: { position: 'absolute', width: 24, height: 24, marginLeft: -12, borderRadius: 12, backgroundColor: '#7655c8', borderWidth: 3, borderColor: '#fff', elevation: 3 }, ends: { flexDirection: 'row', justifyContent: 'space-between' }, save: { backgroundColor: '#6d4bc3', borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center' }, saveDisabled: { backgroundColor: '#b9aed8' }, saveText: { color: '#fff', fontSize: 16, fontWeight: '700' }, message: { color: '#534779', fontSize: 14 },
});
