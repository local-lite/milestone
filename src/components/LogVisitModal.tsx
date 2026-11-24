import type React from 'react';
import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface LogVisitModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogVisitModal: React.FC<LogVisitModalProps> = ({
  visible,
  onClose,
}) => {
  const { addDoctorVisit, activeChild, doctors, primaryDoctor, colors } =
    useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);
  const [date, setDate] = useState(new Date().toISOString());
  const [reason, setReason] = useState('');
  const [pediatricianName, setPediatricianName] = useState(
    primaryDoctor?.name || activeChild?.pediatricianName || '',
  );
  const [clinic, setClinic] = useState(
    primaryDoctor?.clinic || activeChild?.pediatricianClinic || '',
  );
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  const handleSave = () => {
    if (!reason.trim()) return;
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    addDoctorVisit({
      date,
      reason: reason.trim(),
      pediatricianName: pediatricianName.trim() || 'Doctor',
      clinic: clinic.trim() || 'Clinic',
      weightKg: isNaN(w) ? undefined : w,
      heightCm: isNaN(h) ? undefined : h,
      diagnosis: diagnosis.trim() || undefined,
      instructions: instructions.trim() || undefined,
      followUpDate: followUpDate.trim() || undefined,
    });
    setReason('');
    setWeightKg('');
    setHeightCm('');
    setDiagnosis('');
    setInstructions('');
    setFollowUpDate('');
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title="Log Doctor Visit"
      subtitle="Save checkup notes & next appointment"
      onClose={onClose}
      onSave={handleSave}
      saveLabel="Save Visit"
      saveDisabled={!reason.trim()}
    >
      <DatePickerField
        label="Visit Date"
        mode="date"
        value={date}
        onChange={setDate}
        maximumDate={new Date()}
      />

      <View style={s.fieldGroup}>
        <Text style={s.label}>Reason for Visit *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. 12-Month Checkup, Earache"
          placeholderTextColor={colors.onSurfaceVariant}
          value={reason}
          onChangeText={setReason}
        />
      </View>

      {doctors.length > 0 && (
        <View style={s.fieldGroup}>
          <Text style={s.label}>Quick-Select Saved Doctor</Text>
          <View style={s.chipRow}>
            {doctors.map((doc) => {
              const active = pediatricianName === doc.name;
              return (
                <TouchableOpacity
                  key={doc.id}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => {
                    setPediatricianName(doc.name);
                    if (doc.clinic) setClinic(doc.clinic);
                  }}
                >
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {doc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <View style={s.row}>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Doctor Name</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Dr. Sarah Chen"
            placeholderTextColor={colors.onSurfaceVariant}
            value={pediatricianName}
            onChangeText={setPediatricianName}
          />
        </View>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Clinic</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Sunrise Clinic"
            placeholderTextColor={colors.onSurfaceVariant}
            value={clinic}
            onChangeText={setClinic}
          />
        </View>
      </View>

      <CollapsibleSection
        title="Measurements, Notes & Follow-Up"
        icon="clipboard-outline"
        initialExpanded={Boolean(diagnosis || instructions || followUpDate)}
      >
        <View style={s.row}>
          <View style={[s.fieldGroup, { flex: 1 }]}>
            <Text style={s.label}>Weight (kg)</Text>
            <TextInput
              style={s.input}
              placeholder="Optional"
              placeholderTextColor={colors.onSurfaceVariant}
              keyboardType="decimal-pad"
              value={weightKg}
              onChangeText={setWeightKg}
            />
          </View>
          <View style={[s.fieldGroup, { flex: 1 }]}>
            <Text style={s.label}>Height (cm)</Text>
            <TextInput
              style={s.input}
              placeholder="Optional"
              placeholderTextColor={colors.onSurfaceVariant}
              keyboardType="decimal-pad"
              value={heightCm}
              onChangeText={setHeightCm}
            />
          </View>
        </View>
        <View style={s.fieldGroup}>
          <Text style={s.label}>Doctor’s Summary</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Healthy checkup, mild ear infection"
            placeholderTextColor={colors.onSurfaceVariant}
            value={diagnosis}
            onChangeText={setDiagnosis}
          />
        </View>
        <View style={s.fieldGroup}>
          <Text style={s.label}>Care Instructions</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="Next steps, medicines, or reminders"
            placeholderTextColor={colors.onSurfaceVariant}
            multiline
            value={instructions}
            onChangeText={setInstructions}
          />
        </View>
        <DatePickerField
          label="Next Follow-Up Date (Optional)"
          mode="date"
          value={followUpDate}
          onChange={setFollowUpDate}
        />
      </CollapsibleSection>
    </ModalSheet>
  );
};
