import Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';
import { useMemo } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';

export interface ModalSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
  saveDisabled?: boolean;
  saveIcon?: keyof typeof Ionicons.glyphMap;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared bottom-sheet modal shell matching the app's exact visual design.
 * Replaces duplicated Modal + backdrop + header + KeyboardScrollView + footer boilerplate.
 */
export const ModalSheet: React.FC<ModalSheetProps> = ({
  visible,
  title,
  subtitle,
  onClose,
  onSave,
  saveLabel = 'Save',
  saveDisabled = false,
  saveIcon,
  footer,
  children,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useApp();
  const styles = useMemo(() => createSheetStyles(colors), [colors]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={`Close ${title}`}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? (
                <Text style={styles.subtitle}>{subtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons
                name="close"
                size={24}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>

          <KeyboardScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            extraHeight={0}
          >
            {children}
          </KeyboardScrollView>

          {footer !== undefined
            ? footer
            : onSave && (
                <View style={styles.footer}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.saveBtn,
                      saveDisabled && styles.saveBtnDisabled,
                    ]}
                    onPress={onSave}
                    disabled={saveDisabled}
                  >
                    {saveIcon ? (
                      <Ionicons
                        name={saveIcon}
                        size={18}
                        color={colors.onPrimary}
                      />
                    ) : null}
                    <Text style={styles.saveBtnText}>{saveLabel}</Text>
                  </TouchableOpacity>
                </View>
              )}
        </View>
      </View>
    </Modal>
  );
};

export const createFormStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    fieldGroup: {
      marginBottom: 16,
    },
    row: {
      flexDirection: 'row',
      gap: 12,
    },
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      marginBottom: 6,
      textTransform: 'uppercase',
      letterSpacing: 0.3,
    },
    input: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.onSurface,
    },
    textArea: {
      height: 76,
      textAlignVertical: 'top',
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    chipActive: {
      backgroundColor: colors.primaryContainer,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    chipTextActive: {
      color: colors.primary,
    },
  });

const createSheetStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '88%',
      paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onSurface,
    },
    subtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
    },
    body: {
      flexShrink: 1,
    },
    bodyContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24,
    },
    footer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      gap: 12,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
    },
    cancelBtnText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    saveBtn: {
      flex: 2,
      flexDirection: 'row',
      gap: 6,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor: colors.primary,
    },
    saveBtnDisabled: {
      opacity: 0.5,
    },
    saveBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
