import type React from 'react';
import { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Pressable,
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { DatePickerField } from './DatePickerField';
import { CollapsibleSection } from './CollapsibleSection';

interface LogGrowthModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogGrowthModal: React.FC<LogGrowthModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { addGrowthRecord, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [date, setDate] = useState(new Date().toISOString());
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [headCircumferenceCm, setHeadCircumferenceCm] = useState('');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    const hc = parseFloat(headCircumferenceCm);

    if (isNaN(w) && isNaN(h) && isNaN(hc)) {
      return;
    }

    addGrowthRecord({
      date: date.trim(),
      weightKg: isNaN(w) ? undefined : w,
      heightCm: isNaN(h) ? undefined : h,
      headCircumferenceCm: isNaN(hc) ? undefined : hc,
      notes: notes.trim() || undefined,
    });

    setWeightKg('');
    setHeightCm('');
    setHeadCircumferenceCm('');
    setNotes('');
    onClose();
  };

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
          accessibilityLabel="Close growth modal backdrop"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Record Growth Vitals</Text>
              <Text style={styles.subtitle}>Enter pediatric measurements</Text>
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
            <DatePickerField
              label="Measurement Date & Time"
              mode="datetime"
              value={date}
              onChange={(str) => setDate(str)}
              maximumDate={new Date()}
            />

            {/* Vitals side-by-side */}
            <View style={styles.vitalsRow}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Weight (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 9.8"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={weightKg}
                  onChangeText={setWeightKg}
                />
              </View>

              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Height (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 76.5"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={heightCm}
                  onChangeText={setHeightCm}
                />
              </View>
            </View>

            {/* Collapsible infant measurements & clinical notes */}
            <CollapsibleSection
              title="Head Circumference & Notes"
              icon="fitness-outline"
              initialExpanded={Boolean(headCircumferenceCm || notes)}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Head Circumference (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 45.2 (infants < 24 mo)"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={headCircumferenceCm}
                  onChangeText={setHeadCircumferenceCm}
                />
              </View>

              <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                <Text style={styles.label}>Clinical Notes or Observations</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. Measured at pediatrician wellness visit"
                  placeholderTextColor={colors.onSurfaceVariant}
                  multiline
                  numberOfLines={2}
                  value={notes}
                  onChangeText={setNotes}
                />
              </View>
            </CollapsibleSection>
          </KeyboardScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                !weightKg &&
                  !heightCm &&
                  !headCircumferenceCm &&
                  styles.saveBtnDisabled,
              ]}
              onPress={handleSave}
              disabled={!weightKg && !heightCm && !headCircumferenceCm}
            >
              <Text style={styles.saveBtnText}>Save Measurement</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '85%',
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
      fontSize: 11,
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
    fieldGroup: {
      marginBottom: 16,
    },
    vitalsRow: {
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
      height: 70,
      textAlignVertical: 'top',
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
      paddingVertical: 14,
      alignItems: 'center',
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
