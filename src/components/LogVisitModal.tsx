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

interface LogVisitModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogVisitModal: React.FC<LogVisitModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { addDoctorVisit, activeChild } = useApp();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [pediatricianName, setPediatricianName] = useState(activeChild?.pediatricianName || 'Dr. Sarah Mitchell');
  const [clinic, setClinic] = useState(activeChild?.pediatricianClinic || 'St. Jude Pediatrics');
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  const handleSave = () => {
    if (!reason.trim()) return;

    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);

    addDoctorVisit({
      date,
      reason: reason.trim(),
      pediatricianName: pediatricianName.trim() || 'Pediatrician',
      clinic: clinic.trim() || 'Clinic',
      weightKg: isNaN(w) ? undefined : w,
      heightCm: isNaN(h) ? undefined : h,
      diagnosis: diagnosis.trim() || undefined,
      instructions: instructions.trim() || undefined,
      followUpDate: followUpDate.trim() || undefined,
    });

    setReason('');
    setWeightKg('');
    setHeightCm('');
    setDiagnosis('');
    setInstructions('');
    setFollowUpDate('');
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
              <Text style={styles.title}>Log Pediatrician Visit</Text>
              <Text style={styles.subtitle}>Doctor summary, diagnosis & care plan</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Visit Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={THEME.colors.textMuted}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Reason for Visit *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 15-Month Well Child Check, High Fever, Cough"
                placeholderTextColor={THEME.colors.textMuted}
                value={reason}
                onChangeText={setReason}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Attending Doctor</Text>
              <TextInput
                style={styles.input}
                placeholder="Doctor name"
                placeholderTextColor={THEME.colors.textMuted}
                value={pediatricianName}
                onChangeText={setPediatricianName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Clinic or Medical Center</Text>
              <TextInput
                style={styles.input}
                placeholder="Clinic name"
                placeholderTextColor={THEME.colors.textMuted}
                value={clinic}
                onChangeText={setClinic}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Vitals: Weight (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 10.4"
                  placeholderTextColor={THEME.colors.textMuted}
                  keyboardType="decimal-pad"
                  value={weightKg}
                  onChangeText={setWeightKg}
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Vitals: Height (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 78.5"
                  placeholderTextColor={THEME.colors.textMuted}
                  keyboardType="decimal-pad"
                  value={heightCm}
                  onChangeText={setHeightCm}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Doctor's Findings / Diagnosis"}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Clear lungs, throat healthy, teething molars visible"
                placeholderTextColor={THEME.colors.textMuted}
                multiline
                numberOfLines={2}
                value={diagnosis}
                onChangeText={setDiagnosis}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Doctor's Advice & Instructions"}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Continue multivitamin, encourage cup drinking, recheck in 3 months"
                placeholderTextColor={THEME.colors.textMuted}
                multiline
                numberOfLines={2}
                value={instructions}
                onChangeText={setInstructions}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Follow-up Date (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={THEME.colors.textMuted}
                value={followUpDate}
                onChangeText={setFollowUpDate}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, !reason.trim() && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!reason.trim()}
            >
              <Text style={styles.saveBtnText}>Save Visit Record</Text>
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
    maxHeight: '90%',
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
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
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
    height: 60,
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
