import type React from 'react';
import { useMemo, useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import type { FamilyDoctor } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface AddDoctorModalProps {
  visible: boolean;
  onClose: () => void;
  doctorToEdit?: FamilyDoctor | null;
}

const COMMON_SPECIALTIES = [
  'Pediatrician',
  'Family Doctor',
  'Kids Dentist',
  'ENT Specialist',
  'Allergist',
  'General Doctor',
];

const AddDoctorForm: React.FC<AddDoctorModalProps> = ({
  visible,
  onClose,
  doctorToEdit,
}) => {
  const { addDoctor, updateDoctor, colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);

  const [name, setName] = useState(doctorToEdit?.name || '');
  const [specialty, setSpecialty] = useState(
    doctorToEdit?.specialty || 'Pediatrician',
  );
  const [clinic, setClinic] = useState(doctorToEdit?.clinic || '');
  const [phone, setPhone] = useState(doctorToEdit?.phone || '');
  const [email, setEmail] = useState(doctorToEdit?.email || '');
  const [address, setAddress] = useState(doctorToEdit?.address || '');
  const [notes, setNotes] = useState(doctorToEdit?.notes || '');
  const [isPrimary, setIsPrimary] = useState(Boolean(doctorToEdit?.isPrimary));

  const handleSave = () => {
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      specialty: specialty.trim() || undefined,
      clinic: clinic.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
      isPrimary,
    };
    if (doctorToEdit) updateDoctor(doctorToEdit.id, payload);
    else addDoctor(payload);
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title={doctorToEdit ? 'Edit Doctor' : 'Add Family Doctor'}
      subtitle="Save clinic contact details for quick calling"
      onClose={onClose}
      onSave={handleSave}
      saveLabel={doctorToEdit ? 'Save Changes' : 'Add Doctor'}
      saveDisabled={!name.trim()}
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Doctor’s Name *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Dr. Sarah Chen"
          placeholderTextColor={colors.onSurfaceVariant}
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>Specialty</Text>
        <View style={s.chipRow}>
          {COMMON_SPECIALTIES.map((sp) => (
            <TouchableOpacity
              key={sp}
              style={[s.chip, specialty === sp && s.chipActive]}
              onPress={() => setSpecialty(sp)}
            >
              <Text style={[s.chipText, specialty === sp && s.chipTextActive]}>
                {sp}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.row}>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Clinic / Hospital</Text>
          <TextInput
            style={s.input}
            placeholder="Clinic name"
            placeholderTextColor={colors.onSurfaceVariant}
            value={clinic}
            onChangeText={setClinic}
          />
        </View>
        <View style={[s.fieldGroup, { flex: 1 }]}>
          <Text style={s.label}>Phone</Text>
          <TextInput
            style={s.input}
            placeholder="Phone number"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <Text
          style={{ fontSize: 14, fontWeight: '600', color: colors.onSurface }}
        >
          Set as Primary Doctor
        </Text>
        <Switch value={isPrimary} onValueChange={setIsPrimary} />
      </View>

      <CollapsibleSection
        title="Email, Address & Notes"
        icon="location-outline"
        initialExpanded={Boolean(email || address || notes)}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Email</Text>
          <TextInput
            style={s.input}
            placeholder="doctor@clinic.com"
            placeholderTextColor={colors.onSurfaceVariant}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>
        <View style={s.fieldGroup}>
          <Text style={s.label}>Clinic Address</Text>
          <TextInput
            style={s.input}
            placeholder="Street address"
            placeholderTextColor={colors.onSurfaceVariant}
            value={address}
            onChangeText={setAddress}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Notes</Text>
          <TextInput
            style={[s.input, s.textArea]}
            placeholder="Office hours, parking, or nurse line"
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

export const AddDoctorModal: React.FC<AddDoctorModalProps> = (props) => {
  if (!props.visible) return null;
  return (
    <AddDoctorForm key={props.doctorToEdit?.id || 'new-doctor'} {...props} />
  );
};

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
});
