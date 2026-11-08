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
import type { SymptomLog } from '../types';
import { DateTimePickerField } from './DatePickerField';
import { CollapsibleSection } from './CollapsibleSection';

interface LogSymptomModalProps {
  visible: boolean;
  onClose: () => void;
}

const SYMPTOM_TYPES: SymptomLog['symptomType'][] = [
  'Fever',
  'Cough',
  'Rash',
  'Vomiting',
  'Diarrhea',
  'Pain/Fussiness',
  'Other',
];

export const LogSymptomModal: React.FC<LogSymptomModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { addSymptomLog, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [timestamp, setTimestamp] = useState(new Date().toISOString());
  const [symptomType, setSymptomType] =
    useState<SymptomLog['symptomType']>('Fever');
  const [severity, setSeverity] = useState<SymptomLog['severity']>('Mild');
  const [temperatureC, setTemperatureC] = useState('');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    const temp = parseFloat(temperatureC);

    addSymptomLog({
      timestamp: timestamp || new Date().toISOString(),
      symptomType,
      severity,
      temperatureC: isNaN(temp) ? undefined : temp,
      notes: notes.trim() || `${severity} ${symptomType} reported`,
      resolved: false,
    });

    setTemperatureC('');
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
          accessibilityLabel="Close symptom modal backdrop"
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Log Health Symptom</Text>
              <Text style={styles.subtitle}>
                Track child illnesses, fever & discomfort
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
            {/* Symptom Type */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Symptom Type</Text>
              <View style={styles.chipRow}>
                {SYMPTOM_TYPES.map((t) => {
                  const isSelected = symptomType === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setSymptomType(t)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Severity */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Severity Level</Text>
              <View style={styles.segmentContainer}>
                {(
                  ['Mild', 'Moderate', 'Severe'] as SymptomLog['severity'][]
                ).map((s) => {
                  const isSelected = severity === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[
                        styles.segmentBtn,
                        isSelected && styles.segmentBtnActive,
                      ]}
                      onPress={() => setSeverity(s)}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          isSelected && styles.segmentTextActive,
                        ]}
                      >
                        {s}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* If fever: Temperature Input */}
            {symptomType === 'Fever' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Measured Temperature (°C)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 38.5 (or 101.3°F)"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={temperatureC}
                  onChangeText={setTemperatureC}
                />
              </View>
            )}

            {/* Collapsible Date/Time & Observation Notes */}
            <CollapsibleSection
              title="Time & Observation Notes"
              icon="time-outline"
              initialExpanded={Boolean(notes)}
            >
              <DateTimePickerField
                label="Observed Date & Time"
                mode="datetime"
                value={timestamp}
                onChange={(val) => setTimestamp(val)}
                maximumDate={new Date()}
              />

              <View
                style={[styles.fieldGroup, { marginBottom: 0, marginTop: 10 }]}
              >
                <Text style={styles.label}>
                  Observations & Treatments Given
                </Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. Flushed cheeks, irritable before sleep"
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
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Log Symptom</Text>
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
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      marginBottom: 6,
      textTransform: 'uppercase',
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 9999,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    chipActive: {
      backgroundColor: colors.primaryContainer,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    chipTextActive: {
      color: colors.primary,
    },
    segmentContainer: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: 3,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: 'center',
      borderRadius: 8,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    segmentText: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
    },
    segmentTextActive: {
      fontWeight: '700',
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
    saveBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
