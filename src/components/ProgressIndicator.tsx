import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';

type ProgressIndicatorProps = {
  visible: boolean;
  message?: string;
  progress?: number;
};

export function ProgressIndicator({ visible, message = 'Please wait…', progress }: ProgressIndicatorProps) {
  const { colors } = useApp();
  const boundedProgress = progress === undefined ? undefined : Math.max(0, Math.min(progress, 100));

  return (
    <Modal
      visible={visible}
      transparent={false}
      presentationStyle="fullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.background }]}>
        <View style={[styles.content, { backgroundColor: colors.surface }]}>
          <View style={styles.contentGroup}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primaryContainer }]}>
              {boundedProgress === undefined ? (
                <ActivityIndicator size="large" color={colors.primary} />
              ) : (
                <Text style={[styles.progressValue, { color: colors.primary }]}>{Math.round(boundedProgress)}%</Text>
              )}
            </View>
            <Text style={[styles.label, { color: colors.onSurface }]}>{message}</Text>
            {boundedProgress !== undefined ? (
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: Math.round(boundedProgress) }}
                style={[styles.track, { backgroundColor: colors.surfaceVariant }]}
              >
                <View style={[styles.fill, { width: `${boundedProgress}%`, backgroundColor: colors.primary }]} />
              </View>
            ) : null}
            <Text style={[styles.hint, { color: colors.onSurfaceVariant }]}>This may take a moment. Keep the app open.</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  content: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 36, borderRadius: 0, elevation: 0 },
  contentGroup: { width: '100%', maxWidth: 420, alignItems: 'center', transform: [{ translateY: -36 }] },
  iconWrap: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  progressValue: { fontSize: 20, fontWeight: '800' },
  label: { fontSize: 17, fontWeight: '700', marginTop: 22, textAlign: 'center' },
  track: { width: '100%', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 24 },
  fill: { height: '100%', borderRadius: 5 },
  hint: { fontSize: 13, lineHeight: 19, marginTop: 16, textAlign: 'center' },
});
