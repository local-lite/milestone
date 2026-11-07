import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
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
  const { colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close add child modal backdrop"
      />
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
            <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <KeyboardScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          bounces={true}
          extraHeight={40}
        >
            {/* Child Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Child's Full Name *"}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Liam Alexander"
                placeholderTextColor={colors.onSurfaceVariant}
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
                      {isSelected && <Ionicons name="checkmark" size={16} color={colors.onPrimary} />}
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
                  placeholderTextColor={colors.onSurfaceVariant}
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
                placeholderTextColor={colors.onSurfaceVariant}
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
                placeholderTextColor={colors.onSurfaceVariant}
                value={pediatricianName}
                onChangeText={setPediatricianName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Pediatrician Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. +1 (555) 019-2831"
                placeholderTextColor={colors.onSurfaceVariant}
                keyboardType="phone-pad"
                value={pediatricianPhone}
                onChangeText={setPediatricianPhone}
              />
            </View>

            <View style={{ height: 30 }} />
          </KeyboardScrollView>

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

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.onSurface,
  },
  subtitle: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  body: {
    flexShrink: 1,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.onSurface,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceVariant,
    borderRadius: 12,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.onSurfaceVariant,
  },
  segmentTextActive: {
    fontWeight: '700',
    color: colors.primary,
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
    borderColor: colors.onSurface,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceVariant,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onPrimary,
  },
});
