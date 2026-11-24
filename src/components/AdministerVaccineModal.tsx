import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import type {
  ChildVaccineRecord,
  VaccineDefinition,
  VaccineStatus,
} from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface AdministerVaccineModalProps {
  visible: boolean;
  vaccine: VaccineDefinition | null;
  existingRecord?: ChildVaccineRecord;
  onClose: () => void;
}

const STATUSES: { value: VaccineStatus; label: string }[] = [
  { value: 'completed', label: 'Completed' },
  { value: 'due', label: 'Due' },
  { value: 'delayed', label: 'Overdue' },
  { value: 'upcoming', label: 'Upcoming' },
];

export const AdministerVaccineModal: React.FC<AdministerVaccineModalProps> = ({
  visible,
  vaccine,
  existingRecord,
  onClose,
}) => {
  const { setVaccineStatus, colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);

  const [status, setStatus] = useState<VaccineStatus>(
    existingRecord?.status || 'completed',
  );
  const [administeredDate, setAdministeredDate] = useState(
    existingRecord?.administeredDate || new Date().toISOString(),
  );
  const [clinic, setClinic] = useState(existingRecord?.clinic || '');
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
    <ModalSheet
      visible={visible}
      title="Update Vaccine Record"
      subtitle={`${vaccine.name} (Dose ${vaccine.doseNumber}/${vaccine.totalDoses})`}
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Save Record"
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Status</Text>
        <View style={s.chipRow}>
          {STATUSES.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[s.chip, status === opt.value && s.chipActive]}
              onPress={() => setStatus(opt.value)}
            >
              <Text
                style={[s.chipText, status === opt.value && s.chipTextActive]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {status === 'completed' && (
        <DatePickerField
          label="Date Given"
          mode="date"
          value={administeredDate}
          onChange={setAdministeredDate}
          maximumDate={new Date()}
        />
      )}

      <CollapsibleSection
        title="Clinic, Lot # & Notes"
        icon="medical-outline"
        initialExpanded={Boolean(clinic || batchLot || notes)}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Clinic / Doctor’s Office</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Sunrise Pediatrics"
            placeholderTextColor={colors.onSurfaceVariant}
            value={clinic}
            onChangeText={setClinic}
          />
        </View>
        <View style={s.fieldGroup}>
          <Text style={s.label}>Batch / Lot Number (Optional)</Text>
          <TextInput
            style={s.input}
            placeholder="From vaccine card"
            placeholderTextColor={colors.onSurfaceVariant}
            value={batchLot}
            onChangeText={setBatchLot}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes (Optional)</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="Any mild redness or soreness"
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
