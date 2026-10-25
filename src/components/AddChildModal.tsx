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
import { Child, Gender } from '../types';
import { DatePickerField } from './DatePickerField';

interface AddChildModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (childData: Omit<Child, 'id'>) => void;
  initialData?: Child | null;
}

const AVATAR_COLORS = [
  '#0284C7', // Sky
  '#0D9488', // Teal
  '#7C3AED', // Violet
  '#E11D48', // Rose
  '#D97706', // Amber
  '#16A34A', // Emerald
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

const ChildFormContent: React.FC<AddChildModalProps> = ({
  onClose,
  onSubmit,
  initialData,
}) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initialData?.name || '');
  const [birthDate, setBirthDate] = useState(
    initialData?.birthDate || new Date().toISOString().split('T')[0]
  );
  const [gender, setGender] = useState<Gender>(initialData?.gender || 'boy');
  const [bloodType, setBloodType] = useState(initialData?.bloodType || '');
  const [allergiesText, setAllergiesText] = useState(parseAllergies(initialData?.allergies));
  const [pediatricianName, setPediatricianName] = useState(initialData?.pediatricianName || '');
  const [pediatricianPhone, setPediatricianPhone] = useState(initialData?.pediatricianPhone || '');
  const [avatarColor, setAvatarColor] = useState(initialData?.avatarColor || AVATAR_COLORS[0]);

  const handleSave = () => {
    if (!name.trim()) return;

    const allergies = allergiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSubmit({
      name: name.trim(),
      birthDate: birthDate.trim(),
      gender,
      bloodType: bloodType.trim() || undefined,
      allergies: allergies.length > 0 ? allergies : undefined,
      pediatricianName: pediatricianName.trim() || undefined,
      pediatricianPhone: pediatricianPhone.trim() || undefined,
      avatarColor,
    });

    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
        <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {initialData ? 'Edit Child Profile' : 'Add Child Profile'}
              </Text>
              <Text style={styles.subtitle}>Enter birth and pediatric health details</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Child Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Child's Full Name *"}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Liam Alexander"
                placeholderTextColor={THEME.colors.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Birth Date Picker */}
            <DatePickerField
              label="Date of Birth *"
              value={birthDate}
              onChange={(str) => setBirthDate(str)}
              maximumDate={new Date()}
            />

            {/* Gender Selection */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Gender</Text>
              <View style={styles.segmentContainer}>
                {(['boy', 'girl', 'other'] as Gender[]).map((g) => {
                  const isSelected = gender === g;
                  return (
                    <TouchableOpacity
                      key={g}
                      style={[styles.segmentBtn, isSelected && styles.segmentBtnActive]}
                      onPress={() => setGender(g)}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          isSelected && styles.segmentTextActive,
                        ]}
                      >
                        {g === 'boy' ? '👦 Boy' : g === 'girl' ? '👧 Girl' : '✨ Other'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Avatar Color Picker */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Profile Color Accent</Text>
              <View style={styles.colorRow}>
                {AVATAR_COLORS.map((col) => {
                  const isSelected = avatarColor === col;
                  return (
                    <TouchableOpacity
                      key={col}
                      onPress={() => setAvatarColor(col)}
                      style={[
                        styles.colorDot,
                        { backgroundColor: col },
                        isSelected && styles.colorDotSelected,
                      ]}
                    >
                      {isSelected && <Ionicons name="checkmark" size={16} color="#FFF" />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Blood Type & Allergies */}
            <View style={styles.row}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Blood Type</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. O+, A-"
                  placeholderTextColor={THEME.colors.textMuted}
                  value={bloodType}
                  onChangeText={setBloodType}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Known Allergies (separated by comma)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Penicillin, Peanuts, Eggs"
                placeholderTextColor={THEME.colors.textMuted}
                value={allergiesText}
                onChangeText={setAllergiesText}
              />
            </View>

            {/* Pediatrician Info */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Pediatrician Doctor Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Dr. Sarah Mitchell"
                placeholderTextColor={THEME.colors.textMuted}
                value={pediatricianName}
                onChangeText={setPediatricianName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Pediatrician Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. +1 (555) 019-2831"
                placeholderTextColor={THEME.colors.textMuted}
                keyboardType="phone-pad"
                value={pediatricianPhone}
                onChangeText={setPediatricianPhone}
              />
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, !name.trim() && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!name.trim()}
            >
              <Text style={styles.saveBtnText}>Save Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
};

export const AddChildModal: React.FC<AddChildModalProps> = (props) => {
  return (
    <Modal visible={props.visible} animationType="slide" transparent onRequestClose={props.onClose}>
      {props.visible && (
        <ChildFormContent key={props.initialData?.id || 'new_child'} {...props} />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: THEME.colors.cardBackground,
    borderTopLeftRadius: THEME.radii.xl,
    borderTopRightRadius: THEME.radii.xl,
    maxHeight: '90%',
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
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
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: '#0F172A',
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
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
