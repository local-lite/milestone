import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';

interface LogGrowthModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogGrowthModal: React.FC<LogGrowthModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { addGrowthRecord } = useApp();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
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
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Record Growth Vitals</Text>
              <Text style={styles.subtitle}>Enter pediatric measurements</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Measurement Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={THEME.colors.textMuted}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 9.8"
                placeholderTextColor={THEME.colors.textMuted}
                keyboardType="decimal-pad"
                value={weightKg}
                onChangeText={setWeightKg}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Height / Length (cm)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 76.5"
                placeholderTextColor={THEME.colors.textMuted}
                keyboardType="decimal-pad"
                value={heightCm}
                onChangeText={setHeightCm}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Head Circumference (cm)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 45.2"
                placeholderTextColor={THEME.colors.textMuted}
                keyboardType="decimal-pad"
                value={headCircumferenceCm}
                onChangeText={setHeadCircumferenceCm}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Clinical Notes or Observations</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Measured at pediatrician wellness visit"
                placeholderTextColor={THEME.colors.textMuted}
                multiline
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                !weightKg && !heightCm && !headCircumferenceCm && styles.saveBtnDisabled,
              ]}
              onPress={handleSave}
              disabled={!weightKg && !heightCm && !headCircumferenceCm}
            >
              <Text style={styles.saveBtnText}>Save Measurement</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: THEME.colors.cardBackground,
    borderTopLeftRadius: THEME.radii.xl,
    borderTopRightRadius: THEME.radii.xl,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  title: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  subtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: THEME.typography.sizes.base,
    color: THEME.colors.textPrimary,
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
    borderTopColor: THEME.colors.border,
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  cancelBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primary,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
