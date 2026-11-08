import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { FamilyDoctor } from '../types';
import { CollapsibleSection } from './CollapsibleSection';

interface AddDoctorModalProps {
  visible: boolean;
  onClose: () => void;
  doctorToEdit?: FamilyDoctor | null;
}

const COMMON_SPECIALTIES = [
  'Pediatrician',
  'Family Physician',
  'Pediatric Dentist',
  'ENT Specialist',
  'Allergist',
  'General Practitioner',
];

const DoctorModalContent: React.FC<{
  onClose: () => void;
  doctorToEdit?: FamilyDoctor | null;
}> = ({ onClose, doctorToEdit }) => {
  const insets = useSafeAreaInsets();
  const { addDoctor, updateDoctor, colors } = useApp();

  const [name, setName] = useState(doctorToEdit?.name || '');
  const [specialty, setSpecialty] = useState(doctorToEdit?.specialty || 'Pediatrician');
  const [clinic, setClinic] = useState(doctorToEdit?.clinic || '');
  const [phone, setPhone] = useState(doctorToEdit?.phone || '');
  const [email, setEmail] = useState(doctorToEdit?.email || '');
  const [address, setAddress] = useState(doctorToEdit?.address || '');
  const [notes, setNotes] = useState(doctorToEdit?.notes || '');
  const [isPrimary, setIsPrimary] = useState(Boolean(doctorToEdit?.isPrimary));

  const handleSave = () => {
    if (!name.trim()) return;

    if (doctorToEdit) {
      updateDoctor(doctorToEdit.id, {
        name: name.trim(),
        specialty: specialty.trim() || undefined,
        clinic: clinic.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        isPrimary,
      });
    } else {
      addDoctor({
        name: name.trim(),
        specialty: specialty.trim() || undefined,
        clinic: clinic.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        isPrimary,
      });
    }

    onClose();
  };

  const isSaveEnabled = name.trim().length > 0;

  return (
    <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoid}
        >
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            {/* Header */}
            <View style={[styles.headerRow, { borderBottomColor: colors.outline }]}>
              <View style={styles.headerTitleWrap}>
                <Ionicons name="medkit" size={20} color={colors.primary} />
                <Text style={[styles.headerTitle, { color: colors.onSurface }]}>
                  {doctorToEdit ? 'Edit Family Doctor' : 'Add Family Doctor'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Doctor Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.onSurface }]}>
                  Doctor / Provider Name <Text style={{ color: colors.error }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceVariant,
                      color: colors.onSurface,
                      borderColor: colors.outline,
                    },
                  ]}
                  placeholder="e.g. Dr. Sarah Mitchell, MD"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>

              {/* Specialty Quick Chips */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.onSurface }]}>Specialty</Text>
                <View style={styles.chipsRow}>
                  {COMMON_SPECIALTIES.map((item) => {
                    const isSelected = specialty === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSelected ? colors.primary : colors.surfaceVariant,
                            borderColor: isSelected ? colors.primary : colors.outline,
                          },
                        ]}
                        onPress={() => setSpecialty(item)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: isSelected ? colors.onPrimary : colors.onSurfaceVariant,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput
                  style={[
                    styles.input,
                    styles.subInput,
                    {
                      backgroundColor: colors.surfaceVariant,
                      color: colors.onSurface,
                      borderColor: colors.outline,
                    },
                  ]}
                  placeholder="Or enter custom specialty"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={specialty}
                  onChangeText={setSpecialty}
                />
              </View>

              {/* Clinic / Practice */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.onSurface }]}>Clinic / Practice Name</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceVariant,
                      color: colors.onSurface,
                      borderColor: colors.outline,
                    },
                  ]}
                  placeholder="e.g. St. Jude Pediatric Wellness Center"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={clinic}
                  onChangeText={setClinic}
                  autoCapitalize="words"
                />
              </View>

              {/* Phone & Email */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.onSurface }]}>Phone Number</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceVariant,
                      color: colors.onSurface,
                      borderColor: colors.outline,
                    },
                  ]}
                  placeholder="e.g. +1 (555) 234-5678"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              {/* Primary Doctor Toggle */}
              <View
                style={[
                  styles.toggleRow,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.outline,
                  },
                ]}
              >
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.toggleTitle, { color: colors.onSurface }]}>
                    Primary Family Doctor
                  </Text>
                  <Text style={[styles.toggleSubtitle, { color: colors.onSurfaceVariant }]}>
                    Main contact on dashboard and medical reports
                  </Text>
                </View>
                <Switch
                  value={isPrimary}
                  onValueChange={setIsPrimary}
                  trackColor={{ false: colors.outline, true: colors.primary }}
                  thumbColor="#ffffff"
                />
              </View>

              {/* Collapsible Address, Email & Notes */}
              <CollapsibleSection
                title="Address, Email & Office Notes"
                icon="business-outline"
                initialExpanded={Boolean(email || address || notes)}
              >
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.onSurface }]}>Email Address</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surfaceVariant,
                        color: colors.onSurface,
                        borderColor: colors.outline,
                      },
                    ]}
                    placeholder="e.g. dr.mitchell@clinic.org"
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.onSurface }]}>Clinic Address</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.surfaceVariant,
                        color: colors.onSurface,
                        borderColor: colors.outline,
                      },
                    ]}
                    placeholder="e.g. 450 Health Parkway, Suite 200"
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={address}
                    onChangeText={setAddress}
                  />
                </View>

                <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
                  <Text style={[styles.label, { color: colors.onSurface }]}>Office Hours & Notes</Text>
                  <TextInput
                    style={[
                      styles.input,
                      styles.textArea,
                      {
                        backgroundColor: colors.surfaceVariant,
                        color: colors.onSurface,
                        borderColor: colors.outline,
                      },
                    ]}
                    placeholder="e.g. Mon-Fri 8am-5pm. Call triage desk after-hours."
                    placeholderTextColor={colors.onSurfaceVariant}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={2}
                  />
                </View>
              </CollapsibleSection>
            </ScrollView>

            {/* Footer Buttons */}
            <View style={[styles.footerRow, { borderTopColor: colors.outline }]}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.outline }]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelBtnText, { color: colors.onSurfaceVariant }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { backgroundColor: isSaveEnabled ? colors.primary : colors.surfaceVariant },
                ]}
                onPress={handleSave}
                disabled={!isSaveEnabled}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.saveBtnText,
                    { color: isSaveEnabled ? colors.onPrimary : colors.onSurfaceVariant },
                  ]}
                >
                  {doctorToEdit ? 'Save Changes' : 'Add Doctor'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
  );
};

export const AddDoctorModal: React.FC<AddDoctorModalProps> = ({
  visible,
  onClose,
  doctorToEdit,
}) => {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <DoctorModalContent
        key={doctorToEdit?.id ?? 'new'}
        onClose={onClose}
        doctorToEdit={doctorToEdit}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  keyboardAvoid: {
    width: '100%',
    maxHeight: '92%',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    maxHeight: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    maxHeight: 520,
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  subInput: {
    marginTop: 8,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  toggleSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
