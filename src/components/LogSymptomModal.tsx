import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import type { SymptomLog } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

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
const SEVERITIES: SymptomLog['severity'][] = ['Mild', 'Moderate', 'Severe'];

export const LogSymptomModal: React.FC<LogSymptomModalProps> = ({
  visible,
  onClose,
}) => {
  const { addSymptomLog, colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);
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
      notes: notes.trim() || `${severity} ${symptomType} logged`,
      resolved: false,
    });
    setTemperatureC('');
    setNotes('');
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title="Log Symptom"
      subtitle="Track fever, cough, rash & discomfort"
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Save Symptom"
    >
      <DatePickerField
        label="Date & Time"
        mode="datetime"
        value={timestamp}
        onChange={setTimestamp}
      />

      <View style={s.fieldGroup}>
        <Text style={s.label}>Symptom</Text>
        <View style={s.chipRow}>
          {SYMPTOM_TYPES.map((type) => (
            <TouchableOpacity
              key={type}
              style={[s.chip, symptomType === type && s.chipActive]}
              onPress={() => setSymptomType(type)}
            >
              <Text
                style={[s.chipText, symptomType === type && s.chipTextActive]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>How Strong?</Text>
        <View style={s.chipRow}>
          {SEVERITIES.map((sev) => (
            <TouchableOpacity
              key={sev}
              style={[s.chip, severity === sev && s.chipActive]}
              onPress={() => setSeverity(sev)}
            >
              <Text style={[s.chipText, severity === sev && s.chipTextActive]}>
                {sev}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <CollapsibleSection
        title="Temperature & Notes"
        icon="thermometer-outline"
        initialExpanded={
          symptomType === 'Fever' || Boolean(temperatureC || notes)
        }
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Temperature (°C, Optional)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. 38.2"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="decimal-pad"
            value={temperatureC}
            onChangeText={setTemperatureC}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes (Optional)</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="How is your child acting? Eating/drinking ok?"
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
