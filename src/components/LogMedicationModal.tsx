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
import type { Medication } from '../types';
import { DatePickerField } from './DatePickerField';
import { CollapsibleSection } from './CollapsibleSection';

interface LogMedicationModalProps {
  visible: boolean;
  onClose: () => void;
}

const ROUTES: Medication['route'][] = [
  'Oral',
  'Drops',
  'Topical',
  'Inhaler',
  'Other',
];

export const LogMedicationModal: React.FC<LogMedicationModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { addMedication, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [route, setRoute] = useState<Medication['route']>('Oral');
  const [reason, setReason] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString());
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (!name.trim() || !dosage.trim()) return;

    addMedication({
      name: name.trim(),
      dosage: dosage.trim(),
      frequency: frequency.trim() || 'As directed',
      route,
      reason: reason.trim() || 'Health support',
      startDate,
      isActive: true,
      notes: notes.trim() || undefined,
    });

    setName('');
    setDosage('');
    setFrequency('');
    setReason('');
    setStartDate(new Date().toISOString());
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
          accessibilityLabel="Close medication modal backdrop"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add Medication / Supplement</Text>
              <Text style={styles.subtitle}>
                Track dosage schedule & ongoing prescriptions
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
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Medication or Supplement Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Amoxicillin, Vitamin D3, Tylenol"
                placeholderTextColor={colors.onSurfaceVariant}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Dosage Amount *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 5 ml, 250 mg, 1 drop"
                placeholderTextColor={colors.onSurfaceVariant}
                value={dosage}
                onChangeText={setDosage}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Frequency & Dose Interval</Text>
              <View style={[styles.routeRow, { marginBottom: 8 }]}>
                {['Once daily', 'Twice daily', 'Every 4-6h', 'As needed'].map(
                  (preset) => {
                    const isSelected =
                      frequency.toLowerCase() === preset.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={preset}
                        style={[
                          styles.routeChip,
                          isSelected && styles.routeChipActive,
                        ]}
                        onPress={() => setFrequency(preset)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.routeChipText,
                            isSelected && styles.routeChipTextActive,
                          ]}
                        >
                          {preset}
                        </Text>
                      </TouchableOpacity>
                    );
                  },
                )}
              </View>
              <TextInput
                style={styles.input}
                placeholder="Or custom schedule (e.g. Every 8 hours)"
                placeholderTextColor={colors.onSurfaceVariant}
                value={frequency}
                onChangeText={setFrequency}
              />
            </View>

            {/* Collapsible Administration Route, Purpose & Instructions */}
            <CollapsibleSection
              title="Route, Purpose & Instructions"
              icon="medkit-outline"
              initialExpanded={Boolean(reason || notes || route !== 'Oral')}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Administration Route</Text>
                <View style={styles.routeRow}>
                  {ROUTES.map((r) => {
                    const isSelected = route === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        style={[
                          styles.routeChip,
                          isSelected && styles.routeChipActive,
                        ]}
                        onPress={() => setRoute(r)}
                      >
                        <Text
                          style={[
                            styles.routeChipText,
                            isSelected && styles.routeChipTextActive,
                          ]}
                        >
                          {r}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Purpose / Indication</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Ear infection, Teething pain, Daily vitamin"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={reason}
                  onChangeText={setReason}
                />
              </View>

              <DatePickerField
                label="Start Date & Time (First Dose)"
                mode="datetime"
                value={startDate}
                onChange={(str) => setStartDate(str)}
              />

              <View
                style={[styles.fieldGroup, { marginBottom: 0, marginTop: 10 }]}
              >
                <Text style={styles.label}>Instructions or Doctor Advice</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. Shake bottle well. Keep refrigerated. Finish entire 10-day course."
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
                (!name.trim() || !dosage.trim()) && styles.saveBtnDisabled,
              ]}
              onPress={handleSave}
              disabled={!name.trim() || !dosage.trim()}
            >
              <Text style={styles.saveBtnText}>Add Medication</Text>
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
      maxHeight: '90%',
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
    routeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    routeChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 9999,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    routeChipActive: {
      backgroundColor: colors.primaryContainer,
      borderColor: colors.primary,
    },
    routeChipText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    routeChipTextActive: {
      color: colors.primary,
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
    saveBtnDisabled: {
      opacity: 0.5,
    },
    saveBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
