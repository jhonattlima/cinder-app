import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../src/features/auth/auth-state';

export default function Home() {
  const [open, setOpen] = useState(false);
  const { signOut } = useAuth();
  return <View style={styles.page}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir menu" onPress={() => setOpen(true)} style={styles.menuButton}><Text style={styles.hamburger}>☰</Text></Pressable>
      <Text style={styles.brand}>C-Inder</Text>
    </View>
    <View style={styles.content}><Text style={styles.title}>Olá!</Text><Text style={styles.subtitle}>Seu cadastro está pronto.</Text></View>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}>
        <View style={styles.drawer}>
          <View style={styles.drawerHeader}><Text style={styles.drawerTitle}>C-Inder</Text><Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" onPress={() => setOpen(false)} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable></View>
          <Text style={styles.menuCaption}>MENU</Text>
          <Pressable accessibilityRole="button" onPress={() => { setOpen(false); router.push('/(app)/settings'); }} style={styles.item}><Text style={styles.itemIcon}>⚙</Text><Text style={styles.itemText}>Configurações</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => { setOpen(false); void signOut(); }} style={styles.item}><Text style={styles.itemIcon}>↪</Text><Text style={styles.itemText}>Sair</Text></Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" onPress={() => setOpen(false)} style={styles.backdrop} />
      </View>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f7f7fb' }, header: { paddingTop: 42, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#fff' }, menuButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12 }, hamburger: { fontSize: 26, color: '#24213b' }, brand: { fontSize: 21, fontWeight: '800', color: '#302459' }, content: { padding: 26, gap: 8 }, title: { fontSize: 28, fontWeight: '700', color: '#241e38' }, subtitle: { color: '#716c80', fontSize: 16 }, overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(15,12,29,0.48)' }, drawer: { width: '78%', maxWidth: 320, backgroundColor: '#fff', paddingTop: 48, paddingHorizontal: 20 }, backdrop: { flex: 1 }, drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }, drawerTitle: { fontSize: 23, fontWeight: '800', color: '#513b9b' }, close: { padding: 8 }, closeText: { fontSize: 30, lineHeight: 32, color: '#6a6578' }, menuCaption: { color: '#9690a3', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 12 }, item: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 12, borderRadius: 12 }, itemIcon: { fontSize: 22, color: '#6b55b4', width: 28, textAlign: 'center' }, itemText: { fontSize: 16, color: '#302b40', fontWeight: '600' },
});
