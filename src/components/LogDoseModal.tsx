import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { Medication } from '../types';

interface LogDoseModalProps {
  visible: boolean;
  medication: Medication | null;
  onClose: () => void;
}

export const LogDoseModal: React.FC<LogDoseModalProps> = ({ visible, medication, onClose }) => {
  const { logMedicationDose } = useApp();
  const [givenBy, setGivenBy] = useState('Parent');
  const [notes, setNotes] = useState('');

  if (!medication) return null;

  const handleSave = () => {
    logMedicationDose(medication.id, notes.trim() || undefined, givenBy.trim() || 'Parent');
    setNotes('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Confirm Dose Given</Text>
              <Text style={styles.subtitle}>{medication.name} • {medication.dosage}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <View style={styles.infoBox}>
              <Ionicons name="time-outline" size={20} color={THEME.colors.primary} />
              <Text style={styles.infoText}>
                Logging dose at: <Text style={{ fontWeight: '700' }}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
              </Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Administered By</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Mom, Dad, Babysitter"
                placeholderTextColor={THEME.colors.textMuted}
                value={givenBy}
                onChangeText={setGivenBy}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Notes (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Given with apple sauce"
                placeholderTextColor={THEME.colors.textMuted}
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={handleSave}>
              <Ionicons name="checkmark-circle" size={18} color="#FFF" />
              <Text style={styles.confirmBtnText}>Record Dose</Text>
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
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    overflow: 'hidden',
    ...THEME.shadows.card,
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
    color: THEME.colors.primaryDark,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    padding: 20,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primaryLight,
    padding: 12,
    borderRadius: THEME.radii.md,
    marginBottom: 16,
  },
  infoText: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.primaryDark,
  },
  fieldGroup: {
    marginBottom: 14,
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
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  cancelBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primary,
    gap: 6,
  },
  confirmBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
