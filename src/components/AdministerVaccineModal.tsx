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
import type {
  VaccineDefinition,
  VaccineStatus,
  ChildVaccineRecord,
} from '../types';
import { DatePickerField } from './DatePickerField';
import { CollapsibleSection } from './CollapsibleSection';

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
  const { setVaccineStatus, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [status, setStatus] = useState<VaccineStatus>(
    existingRecord?.status || 'completed',
  );
  const [administeredDate, setAdministeredDate] = useState(
    existingRecord?.administeredDate || new Date().toISOString(),
  );
  const [clinic, setClinic] = useState(
    existingRecord?.clinic || 'St. Jude Pediatrics',
  );
  const [batchLot, setBatchLot] = useState(existingRecord?.batchLot || '');
  const [notes, setNotes] = useState(existingRecord?.notes || '');

  if (!vaccine) return null;

  const handleSave = () => {
    setVaccineStatus(vaccine.id, status, {
      administeredDate:
        status === 'completed' ? administeredDate.trim() : undefined,
      clinic: clinic.trim() || undefined,
      batchLot: batchLot.trim() || undefined,
      notes: notes.trim() || undefined,
    });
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
          accessibilityLabel="Close vaccine modal backdrop"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Update Vaccine Record</Text>
              <Text style={styles.subtitle}>
                {vaccine.name} (Dose {vaccine.doseNumber}/{vaccine.totalDoses})
              </Text>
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
            {/* Status Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Immunization Status</Text>
              <View style={styles.statusRow}>
                {(
                  ['completed', 'due', 'upcoming', 'delayed'] as VaccineStatus[]
                ).map((st) => {
                  const isSelected = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.statusChip,
                        isSelected && styles.statusChipActive,
                      ]}
                      onPress={() => setStatus(st)}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          isSelected && styles.statusChipTextActive,
                        ]}
                      >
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
              <DatePickerField
                label="Date & Time Administered"
                mode="datetime"
                value={administeredDate}
                onChange={(str) => setAdministeredDate(str)}
                maximumDate={new Date()}
              />
            )}

            {/* Collapsible Clinic, Batch & Notes */}
            <CollapsibleSection
              title="Clinic, Batch # & Notes"
              icon="shield-checkmark-outline"
              initialExpanded={Boolean(
                batchLot ||
                notes ||
                (clinic && clinic !== 'St. Jude Pediatrics'),
              )}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Administering Clinic / Provider
                </Text>
                <TextInput
                  style={styles.input}
                  value={clinic}
                  onChangeText={setClinic}
                  placeholder="e.g. St. Jude Pediatrics"
                  placeholderTextColor={colors.onSurfaceVariant}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Batch / Lot Number (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={batchLot}
                  onChangeText={setBatchLot}
                  placeholder="e.g. DTP-88412"
                  placeholderTextColor={colors.onSurfaceVariant}
                />
              </View>

              <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                <Text style={styles.label}>Reaction or Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g. Mild low-grade fever next day, resolved"
                  placeholderTextColor={colors.onSurfaceVariant}
                  multiline
                  numberOfLines={2}
                />
              </View>
            </CollapsibleSection>
          </KeyboardScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Save Vaccine Record</Text>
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
      color: colors.primary,
      fontWeight: '600',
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
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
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
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    statusChipActive: {
      backgroundColor: colors.primaryContainer,
      borderColor: colors.primary,
    },
    statusChipText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    statusChipTextActive: {
      color: colors.primary,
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
      height: 60,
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
    saveBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
