import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import type { Medication } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { DateTimePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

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
  const s = useMemo(() => createFormStyles(colors), [colors]);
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
    <ModalSheet
      visible={visible}
      title="Confirm Dose Given"
      subtitle={`${medication.name} • ${medication.dosage}`}
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Record Dose"
      saveIcon="checkmark-circle"
    >
      <DateTimePickerField
        label="Date & Time Given"
        mode="datetime"
        value={doseTime}
        onChange={setDoseTime}
      />

      <CollapsibleSection
        title="Caregiver & Notes"
        icon="person-outline"
        initialExpanded={Boolean(notes || (givenBy && givenBy !== 'Parent'))}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Given By</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Mom, Dad, Babysitter"
            placeholderTextColor={colors.onSurfaceVariant}
            value={givenBy}
            onChangeText={setGivenBy}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes (Optional)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Given with apple sauce"
            placeholderTextColor={colors.onSurfaceVariant}
            value={notes}
            onChangeText={setNotes}
          />
        </View>
      </CollapsibleSection>
    </ModalSheet>
  );
};
