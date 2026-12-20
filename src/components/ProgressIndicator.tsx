import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';

type ProgressIndicatorProps = {
  visible: boolean;
  message?: string;
  progress?: number;
  colors: AppThemeColors;
};

export function ProgressIndicator({
  visible,
  message = 'Please wait…',
  progress,
  colors,
}: ProgressIndicatorProps) {
  const boundedProgress =
    progress === undefined ? undefined : Math.max(0, Math.min(progress, 100));
  const [heartbeatScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) {
      heartbeatScale.setValue(1);
      return;
    }

    const heartbeat = Animated.loop(
      Animated.sequence([
        Animated.timing(heartbeatScale, {
          toValue: 1.24,
          duration: 180,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heartbeatScale, {
          toValue: 1.04,
          duration: 130,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heartbeatScale, {
          toValue: 1.18,
          duration: 180,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heartbeatScale, {
          toValue: 1,
          duration: 250,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(560),
      ]),
    );

    heartbeat.start();
    return () => heartbeat.stop();
  }, [heartbeatScale, visible]);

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
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Animated.View style={{ transform: [{ scale: heartbeatScale }] }}>
                <Ionicons name="heart" size={42} color={colors.primary} />
              </Animated.View>
            </View>
            <Text style={[styles.label, { color: colors.onSurface }]}>
              {message}
            </Text>
            {boundedProgress !== undefined ? (
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: Math.round(boundedProgress),
                }}
                style={[
                  styles.track,
                  { backgroundColor: colors.surfaceVariant },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${boundedProgress}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
              </View>
            ) : (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={styles.spinner}
              />
            )}
            {boundedProgress !== undefined ? (
              <Text style={[styles.progressValue, { color: colors.primary }]}>
                {Math.round(boundedProgress)}%
              </Text>
            ) : null}
            <Text style={[styles.hint, { color: colors.onSurfaceVariant }]}>
              This may take a moment. Keep the app open.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  content: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 36,
    borderRadius: 0,
    elevation: 0,
  },
  contentGroup: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    transform: [{ translateY: -36 }],
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressValue: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },
  label: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 22,
    textAlign: 'center',
  },
  track: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 24,
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  spinner: {
    marginTop: 20,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 16,
    textAlign: 'center',
  },
});
