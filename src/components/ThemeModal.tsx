import Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { ThemeMode } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { ModalSheet } from './ModalSheet';

interface ThemeModalProps {
  visible: boolean;
  onClose: () => void;
}

const THEME_OPTIONS: { id: ThemeMode; title: string; subtitle: string }[] = [
  { id: 'device', title: 'System Mode', subtitle: "Match your phone's theme" },
  { id: 'light', title: 'Light Mode', subtitle: 'Always use light theme' },
  { id: 'dark', title: 'Dark Mode', subtitle: 'Always use dark theme' },
];

export const ThemeModal: React.FC<ThemeModalProps> = ({ visible, onClose }) => {
  const { themeMode, setThemeMode, colors } = useApp();

  return (
    <ModalSheet
      visible={visible}
      title="Choose Theme"
      subtitle="Select your preferred appearance"
      onClose={onClose}
      footer={null}
    >
      <View style={{ gap: 10 }}>
        {THEME_OPTIONS.map((opt) => {
          const selected = themeMode === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              style={[
                styles.row,
                {
                  backgroundColor: selected
                    ? colors.primaryContainer
                    : colors.surfaceVariant,
                  borderColor: selected
                    ? colors.primary
                    : colors.outlineVariant,
                },
              ]}
              onPress={() => {
                setThemeMode(opt.id);
                onClose();
              }}
              activeOpacity={0.75}
            >
              <Ionicons
                name={selected ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={selected ? colors.primary : colors.onSurfaceVariant}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.onSurface }]}>
                  {opt.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                  {opt.subtitle}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
});
