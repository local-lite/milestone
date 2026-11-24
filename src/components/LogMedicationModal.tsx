import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import type { Medication } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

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
  const { addMedication, colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);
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
    <ModalSheet
      visible={visible}
      title="Add Medicine / Vitamin"
      subtitle="Track dosage schedule & daily reminders"
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Save Medicine"
      saveDisabled={!name.trim() || !dosage.trim()}
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Medicine Name *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Vitamin D3, Children's Tylenol"
          placeholderTextColor={colors.onSurfaceVariant}
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={s.row}>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Dose Amount *</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. 5 ml"
            placeholderTextColor={colors.onSurfaceVariant}
            value={dosage}
            onChangeText={setDosage}
          />
        </View>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>How Often</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Twice a day"
            placeholderTextColor={colors.onSurfaceVariant}
            value={frequency}
            onChangeText={setFrequency}
          />
        </View>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>How It’s Given</Text>
        <View style={s.chipRow}>
          {ROUTES.map((r) => (
            <TouchableOpacity
              key={r}
              style={[s.chip, route === r && s.chipActive]}
              onPress={() => setRoute(r)}
            >
              <Text style={[s.chipText, route === r && s.chipTextActive]}>
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <CollapsibleSection
        title="Reason, Start Date & Notes"
        icon="document-text-outline"
        initialExpanded={Boolean(reason || notes)}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>What It’s For</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Ear infection, Daily vitamin"
            placeholderTextColor={colors.onSurfaceVariant}
            value={reason}
            onChangeText={setReason}
          />
        </View>
        <DatePickerField
          label="Start Date"
          mode="date"
          value={startDate}
          onChange={setStartDate}
        />
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes (Optional)</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="Give with food, shake well, etc."
            placeholderTextColor={colors.onSurfaceVariant}
            multiline
            value={notes}
            onChangeText={setNotes}
          />
        </View>
      </CollapsibleSection>
    </ModalSheet>
  );
};
