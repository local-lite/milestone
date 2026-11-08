import type React from 'react';
import { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { Ionicons } from '@expo/vector-icons';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import type { Medication } from '../types';
import { DateTimePickerField } from './DatePickerField';
import { CollapsibleSection } from './CollapsibleSection';

interface LogDoseModalProps {
  visible: boolean;
  medication: Medication | null;
  onClose: () => void;
}

export const LogDoseModal: React.FC<LogDoseModalProps> = ({
  visible,
  medication,
  onClose,
}) => {
  const { logMedicationDose, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [doseTime, setDoseTime] = useState(() => new Date().toISOString());
  const [givenBy, setGivenBy] = useState('Parent');
  const [notes, setNotes] = useState('');

  if (!medication) return null;

  const handleSave = () => {
    logMedicationDose(
      medication.id,
      notes.trim() || undefined,
      givenBy.trim() || 'Parent',
      doseTime,
    );
    setNotes('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close dose modal backdrop"
        />
        <View style={styles.content}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Confirm Dose Given</Text>
              <Text style={styles.subtitle}>
                {medication.name} • {medication.dosage}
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
            showsVerticalScrollIndicator={false}
            extraHeight={0}
          >
            <DateTimePickerField
              label="Date & Time Given"
              mode="datetime"
              value={doseTime}
              onChange={(val) => setDoseTime(val)}
            />

            <CollapsibleSection
              title="Caregiver & Notes"
              icon="person-outline"
              initialExpanded={Boolean(
                notes || (givenBy && givenBy !== 'Parent'),
              )}
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Administered By</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Mom, Dad, Babysitter"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={givenBy}
                  onChangeText={setGivenBy}
                />
              </View>

              <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                <Text style={styles.label}>Notes (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Given with apple sauce"
                  placeholderTextColor={colors.onSurfaceVariant}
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
            <TouchableOpacity style={styles.confirmBtn} onPress={handleSave}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.onPrimary}
              />
              <Text style={styles.confirmBtnText}>Record Dose</Text>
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
      justifyContent: 'center',
      padding: 20,
    },
    content: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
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
      padding: 20,
    },
    fieldGroup: {
      marginBottom: 14,
    },
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      marginBottom: 6,
      textTransform: 'uppercase',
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
    footer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      gap: 12,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 12,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
    },
    cancelBtnText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    confirmBtn: {
      flex: 2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: colors.primary,
      gap: 6,
    },
    confirmBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
