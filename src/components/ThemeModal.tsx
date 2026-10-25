import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors, ThemeMode } from '../constants/theme';
import { useApp } from '../context/AppContext';

interface ThemeModalProps {
  visible: boolean;
  onClose: () => void;
}

interface ThemeOptionItem {
  id: ThemeMode;
  title: string;
  subtitle: string;
}

const THEME_OPTIONS: ThemeOptionItem[] = [
  {
    id: 'device',
    title: 'System Mode',
    subtitle: "Match your phone's theme",
  },
  {
    id: 'light',
    title: 'Light Mode',
    subtitle: 'Always use light theme',
  },
  {
    id: 'dark',
    title: 'Dark Mode',
    subtitle: 'Always use dark theme',
  },
];

export const ThemeModal: React.FC<ThemeModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { themeMode, setThemeMode, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleSelect = (id: ThemeMode) => {
    setThemeMode(id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={[
                styles.sheet,
                { paddingBottom: Math.max(insets.bottom + 16, 28) },
              ]}
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerTextCol}>
                  <Text style={styles.title}>Choose Theme</Text>
                  <Text style={styles.subtitle}>Select your preferred theme mode</Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close theme picker"
                >
                  <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>

              {/* Options List */}
              <View style={styles.optionsList}>
                {THEME_OPTIONS.map((opt) => {
                  const isSelected = themeMode === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.optionRow,
                        isSelected && [
                          styles.optionRowSelected,
                          { backgroundColor: colors.primaryContainer },
                        ],
                      ]}
                      onPress={() => handleSelect(opt.id)}
                      activeOpacity={0.7}
                    >
                      {/* Radio button */}
                      <View
                        style={[
                          styles.radioOuter,
                          {
                            borderColor: isSelected
                              ? colors.primary
                              : colors.outlineVariant,
                          },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.radioInner,
                              { backgroundColor: colors.primary },
                            ]}
                          />
                        )}
                      </View>

                      {/* Text details */}
                      <View style={styles.optionTextCol}>
                        <Text style={styles.optionTitle}>{opt.title}</Text>
                        <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 8,
    },
    headerTextCol: {
      flex: 1,
      paddingRight: 12,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.onSurface,
      letterSpacing: -0.2,
    },
    subtitle: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    optionsList: {
      marginTop: 12,
      gap: 6,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 14,
      gap: 14,
    },
    optionRowSelected: {
      // tinted container background applied dynamically via colors.primaryContainer
    },
    radioOuter: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    optionTextCol: {
      flex: 1,
    },
    optionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.onSurface,
    },
    optionSubtitle: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
  });
