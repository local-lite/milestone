import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import type { AppThemeColors } from '../constants/theme';

type DemoDataOverlayProps = {
  operation: 'seeding' | 'clearing' | null;
  colors: AppThemeColors;
};

export function DemoDataOverlay({ operation, colors }: DemoDataOverlayProps) {
  const visible = operation !== null;
  const label = operation === 'seeding' ? 'Restoring demo data…' : 'Clearing demo data…';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View style={[styles.content, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.label, { color: colors.onSurface }]}>{label}</Text>
          <Text style={[styles.detail, { color: colors.onSurfaceVariant }]}>Please wait while your local records are updated.</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  content: { width: '100%', maxWidth: 320, alignItems: 'center', padding: 28, borderRadius: 18 },
  label: { fontSize: 17, fontWeight: '700', marginTop: 18, textAlign: 'center' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: 'center' },
});
