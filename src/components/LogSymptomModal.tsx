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
import { SymptomLog } from '../types';
import { DateTimePickerField } from './DatePickerField';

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

export const LogSymptomModal: React.FC<LogSymptomModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { addSymptomLog } = useApp();
  const [timestamp, setTimestamp] = useState(new Date().toISOString());
  const [symptomType, setSymptomType] = useState<SymptomLog['symptomType']>('Fever');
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
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Log Health Symptom</Text>
              <Text style={styles.subtitle}>Track child illnesses, fever & discomfort</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Date & Time Observed */}
            <DateTimePickerField
              label="Observed Date & Time"
              mode="datetime"
              value={timestamp}
              onChange={(val) => setTimestamp(val)}
              maximumDate={new Date()}
            />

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
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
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
                {(['Mild', 'Moderate', 'Severe'] as SymptomLog['severity'][]).map((s) => {
                  const isSelected = severity === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.segmentBtn, isSelected && styles.segmentBtnActive]}
                      onPress={() => setSeverity(s)}
                    >
                      <Text style={[styles.segmentText, isSelected && styles.segmentTextActive]}>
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
                  placeholderTextColor={THEME.colors.textMuted}
                  keyboardType="decimal-pad"
                  value={temperatureC}
                  onChangeText={setTemperatureC}
                />
              </View>
            )}

            {/* Observation Notes */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Observations & Treatments Given</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Flushed cheeks, irritable before sleep. Administered infant Tylenol."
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
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Log Symptom</Text>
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
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  chipActive: {
    backgroundColor: THEME.colors.primaryLight,
    borderColor: THEME.colors.primary,
  },
  chipText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  chipTextActive: {
    color: THEME.colors.primaryDark,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: THEME.radii.sm,
  },
  segmentBtnActive: {
    backgroundColor: THEME.colors.cardBackground,
    ...THEME.shadows.subtle,
  },
  segmentText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '500',
    color: THEME.colors.textSecondary,
  },
  segmentTextActive: {
    fontWeight: '700',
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
  saveBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
