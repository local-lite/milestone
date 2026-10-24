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
import { VaccineDefinition, VaccineStatus, ChildVaccineRecord } from '../types';

interface AdministerVaccineModalProps {
  visible: boolean;
  vaccine: VaccineDefinition | null;
  existingRecord?: ChildVaccineRecord;
  onClose: () => void;
}

export const AdministerVaccineModal: React.FC<AdministerVaccineModalProps> = ({
  visible,
  vaccine,
  existingRecord,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { setVaccineStatus } = useApp();

  const [status, setStatus] = useState<VaccineStatus>(existingRecord?.status || 'completed');
  const [administeredDate, setAdministeredDate] = useState(
    existingRecord?.administeredDate || new Date().toISOString().split('T')[0]
  );
  const [clinic, setClinic] = useState(existingRecord?.clinic || 'St. Jude Pediatrics');
  const [batchLot, setBatchLot] = useState(existingRecord?.batchLot || '');
  const [notes, setNotes] = useState(existingRecord?.notes || '');

  if (!vaccine) return null;

  const handleSave = () => {
    setVaccineStatus(vaccine.id, status, {
      administeredDate: status === 'completed' ? administeredDate.trim() : undefined,
      clinic: clinic.trim() || undefined,
      batchLot: batchLot.trim() || undefined,
      notes: notes.trim() || undefined,
    });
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
              <Text style={styles.title}>Update Vaccine Record</Text>
              <Text style={styles.subtitle}>
                {vaccine.name} (Dose {vaccine.doseNumber}/{vaccine.totalDoses})
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Status Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Immunization Status</Text>
              <View style={styles.statusRow}>
                {(['completed', 'due', 'upcoming', 'delayed'] as VaccineStatus[]).map((st) => {
                  const isSelected = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.statusChip, isSelected && styles.statusChipActive]}
                      onPress={() => setStatus(st)}
                    >
                      <Text style={[styles.statusChipText, isSelected && styles.statusChipTextActive]}>
                        {st === 'completed'
                          ? '✅ Completed'
                          : st === 'due'
                          ? '⚠️ Due'
                          : st === 'upcoming'
                          ? '📅 Upcoming'
                          : '⏸ Delayed'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {status === 'completed' && (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Date Administered (YYYY-MM-DD) *</Text>
                  <TextInput
                    style={styles.input}
                    value={administeredDate}
                    onChangeText={setAdministeredDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={THEME.colors.textMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Administering Clinic / Provider</Text>
                  <TextInput
                    style={styles.input}
                    value={clinic}
                    onChangeText={setClinic}
                    placeholder="e.g. St. Jude Pediatrics"
                    placeholderTextColor={THEME.colors.textMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Batch / Lot Number (Optional)</Text>
                  <TextInput
                    style={styles.input}
                    value={batchLot}
                    onChangeText={setBatchLot}
                    placeholder="e.g. DTP-88412"
                    placeholderTextColor={THEME.colors.textMuted}
                  />
                </View>
              </>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Reaction or Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Mild low-grade fever next day, resolved with cold compress"
                placeholderTextColor={THEME.colors.textMuted}
                multiline
                numberOfLines={2}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Save Vaccine Record</Text>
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
    color: THEME.colors.primaryDark,
    fontWeight: '600',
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
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  statusChipActive: {
    backgroundColor: THEME.colors.primaryLight,
    borderColor: THEME.colors.primary,
  },
  statusChipText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  statusChipTextActive: {
    color: THEME.colors.primaryDark,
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
  saveBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
