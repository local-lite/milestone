import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { generateUUID } from 'local-lite/uuid';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { getSyncClient } from '../db';
import {
  deleteChildPhoto,
  saveChildPhoto,
} from '../services/photoStorageService';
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
  const { colors, currentUser } = useApp();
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
  const [photoUri, setPhotoUri] = useState<string | undefined>(
    initialData?.photoUri,
  );
  const [photoChanged, setPhotoChanged] = useState(false);

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Photo Access Needed',
        'Please allow photo library access in your phone settings to choose a child photo.',
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
      setPhotoChanged(true);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const allergies = allergiesText
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

    let finalPhotoUri = photoUri;
    if (photoChanged) {
      try {
        const client = await getSyncClient(
          currentUser?.id,
          currentUser?.provider,
        );
        const photoKeyId = initialData?.id || generateUUID();
        if (photoUri) {
          const blob = await saveChildPhoto(client, photoKeyId, photoUri);
          finalPhotoUri = blob.remoteUrl || blob.localPath || photoUri;
        } else if (initialData?.id) {
          await deleteChildPhoto(client, initialData.id);
          finalPhotoUri = undefined;
        }
      } catch (err) {
        console.warn(
          'Could not persist child photo to local-lite storage:',
          err,
        );
      }
    }

    onSubmit({
      name: name.trim(),
      birthDate: birthDate.trim(),
      gender,
      bloodType: bloodType.trim() || undefined,
      allergies: allergies.length > 0 ? allergies : undefined,
      avatarColor,
      photoUri: finalPhotoUri,
    });
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title={initialData ? 'Edit Child Profile' : 'Add Child Profile'}
      subtitle="Personalize milestones, vaccines & growth tracking"
      onClose={onClose}
      onSave={() => void handleSave()}
      saveLabel={initialData ? 'Save Changes' : 'Add Child'}
      saveDisabled={!name.trim()}
    >
      <View style={styles.photoRow}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photoPreview} />
        ) : (
          <View style={[styles.photoPreview, { backgroundColor: avatarColor }]}>
            <Text style={styles.photoInitial}>
              {(name.trim() || 'C').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.label}>Child Photo (Optional)</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[
                s.chip,
                s.chipActive,
                { flexDirection: 'row', alignItems: 'center', gap: 6 },
              ]}
              onPress={() => void handlePickPhoto()}
            >
              <Ionicons name="image-outline" size={16} color={colors.primary} />
              <Text style={[s.chipText, s.chipTextActive]}>
                {photoUri ? 'Change Photo' : 'Pick Photo'}
              </Text>
            </TouchableOpacity>
            {photoUri && (
              <TouchableOpacity
                style={s.chip}
                onPress={() => {
                  setPhotoUri(undefined);
                  setPhotoChanged(true);
                }}
              >
                <Text style={[s.chipText, { color: colors.error }]}>
                  Remove
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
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
              <Text
                style={[s.chipText, gender === g.value && s.chipTextActive]}
              >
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
  return <AddChildForm key={props.initialData?.id || 'new-child'} {...props} />;
};

const styles = StyleSheet.create({
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  photoPreview: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoInitial: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
});
