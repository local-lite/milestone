import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface LogGrowthModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogGrowthModal: React.FC<LogGrowthModalProps> = ({
  visible,
  onClose,
}) => {
  const { addGrowthRecord, colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);
  const [date, setDate] = useState(new Date().toISOString());
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [headCircumferenceCm, setHeadCircumferenceCm] = useState('');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    const hc = parseFloat(headCircumferenceCm);
    if (isNaN(w) && isNaN(h) && isNaN(hc)) return;

    addGrowthRecord({
      date: date.trim(),
      weightKg: isNaN(w) ? undefined : w,
      heightCm: isNaN(h) ? undefined : h,
      headCircumferenceCm: isNaN(hc) ? undefined : hc,
      notes: notes.trim() || undefined,
    });
    setWeightKg('');
    setHeightCm('');
    setHeadCircumferenceCm('');
    setNotes('');
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title="Record Growth"
      subtitle="Enter height, weight & head size"
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Save Measurement"
      saveDisabled={!weightKg && !heightCm && !headCircumferenceCm}
    >
      <DatePickerField
        label="Measurement Date & Time"
        mode="datetime"
        value={date}
        onChange={setDate}
        maximumDate={new Date()}
      />

      <View style={s.row}>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Weight (kg)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. 9.8"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="decimal-pad"
            value={weightKg}
            onChangeText={setWeightKg}
          />
        </View>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Height / Length (cm)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. 78.5"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="decimal-pad"
            value={heightCm}
            onChangeText={setHeightCm}
          />
        </View>
      </View>

      <CollapsibleSection
        title="Head Size & Notes"
        icon="resize-outline"
        initialExpanded={Boolean(headCircumferenceCm || notes)}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Head Circumference (cm)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. 46.2"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="decimal-pad"
            value={headCircumferenceCm}
            onChangeText={setHeadCircumferenceCm}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes (Optional)</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="e.g. Measured at checkup"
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
