import type React from 'react';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import type { Child, Gender } from '../types';
import { CollapsibleSection } from './CollapsibleSection';
import { DatePickerField } from './DatePickerField';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface AddChildModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (childData: Omit<Child, 'id'>) => void;
  initialData?: Child | null;
}

const AVATAR_COLORS = [
  '#0284C7',
  '#0D9488',
  '#7C3AED',
  '#E11D48',
  '#D97706',
  '#16A34A',
];
const GENDERS: { value: Gender; label: string }[] = [
  { value: 'boy', label: 'Boy' },
  { value: 'girl', label: 'Girl' },
  { value: 'other', label: 'Other' },
];

function parseAllergies(allergies?: string[] | string): string {
  if (Array.isArray(allergies)) return allergies.join(', ');
  if (typeof allergies === 'string') {
    try {
      const parsed = JSON.parse(allergies);
      return Array.isArray(parsed) ? parsed.join(', ') : allergies;
    } catch {
      return allergies;
    }
  }
  return '';
}

const AddChildForm: React.FC<AddChildModalProps> = ({
  visible,
  onClose,
  onSubmit,
  initialData,
}) => {
  const { colors } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);

  const [name, setName] = useState(initialData?.name || '');
  const [birthDate, setBirthDate] = useState(
    initialData?.birthDate || new Date().toISOString().split('T')[0],
  );
  const [gender, setGender] = useState<Gender>(initialData?.gender || 'boy');
  const [bloodType, setBloodType] = useState(initialData?.bloodType || '');
  const [allergiesText, setAllergiesText] = useState(
    parseAllergies(initialData?.allergies),
  );
  const [avatarColor, setAvatarColor] = useState(
    initialData?.avatarColor || AVATAR_COLORS[0],
  );

  const handleSave = () => {
    if (!name.trim()) return;
    const allergies = allergiesText
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    onSubmit({
      name: name.trim(),
      birthDate: birthDate.trim(),
      gender,
      bloodType: bloodType.trim() || undefined,
      allergies: allergies.length > 0 ? allergies : undefined,
      avatarColor,
    });
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title={initialData ? 'Edit Child Profile' : 'Add Child Profile'}
      subtitle="Personalize milestones, vaccines & growth tracking"
      onClose={onClose}
      onSave={handleSave}
      saveLabel={initialData ? 'Save Changes' : 'Add Child'}
      saveDisabled={!name.trim()}
    >
      <View style={s.fieldGroup}>
        <Text style={s.label}>Child’s Name *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Kim Alexandra"
          placeholderTextColor={colors.onSurfaceVariant}
          value={name}
          onChangeText={setName}
        />
      </View>

      <DatePickerField
        label="Date of Birth"
        mode="date"
        value={birthDate}
        onChange={setBirthDate}
        maximumDate={new Date()}
      />

      <View style={s.fieldGroup}>
        <Text style={s.label}>Gender</Text>
        <View style={s.chipRow}>
          {GENDERS.map((g) => (
            <TouchableOpacity
              key={g.value}
              style={[s.chip, gender === g.value && s.chipActive]}
              onPress={() => setGender(g.value)}
            >
              <Text style={[s.chipText, gender === g.value && s.chipTextActive]}>
                {g.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>Profile Color</Text>
        <View style={styles.colorRow}>
          {AVATAR_COLORS.map((hex) => (
            <TouchableOpacity
              key={hex}
              onPress={() => setAvatarColor(hex)}
              style={[
                styles.swatch,
                { backgroundColor: hex },
                avatarColor === hex && {
                  borderWidth: 3,
                  borderColor: colors.onSurface,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <CollapsibleSection
        title="Blood Type & Allergies (Optional)"
        icon="heart-outline"
        initialExpanded={Boolean(bloodType || allergiesText)}
      >
        <View style={s.fieldGroup}>
          <Text style={s.label}>Blood Type</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. O+, A-"
            placeholderTextColor={colors.onSurfaceVariant}
            value={bloodType}
            onChangeText={setBloodType}
          />
        </View>
        <View style={[s.fieldGroup, { marginBottom: 0 }]}>
          <Text style={s.label}>Allergies (comma separated)</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Peanuts, Penicillin"
            placeholderTextColor={colors.onSurfaceVariant}
            value={allergiesText}
            onChangeText={setAllergiesText}
          />
        </View>
      </CollapsibleSection>
    </ModalSheet>
  );
};

export const AddChildModal: React.FC<AddChildModalProps> = (props) => {
  if (!props.visible) return null;
  return (
    <AddChildForm
      key={props.initialData?.id || 'new-child'}
      {...props}
    />
  );
};

const styles = StyleSheet.create({
  colorRow: { flexDirection: 'row', gap: 12 },
  swatch: { width: 34, height: 34, borderRadius: 17 },
});
