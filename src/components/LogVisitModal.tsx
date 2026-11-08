import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { KeyboardScrollView } from 'react-native-keyboard-scroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { DatePickerField } from './DatePickerField';

interface LogVisitModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LogVisitModal: React.FC<LogVisitModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { addDoctorVisit, activeChild, doctors, primaryDoctor, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [date, setDate] = useState(new Date().toISOString());
  const [reason, setReason] = useState('');
  const [pediatricianName, setPediatricianName] = useState(
    primaryDoctor?.name || activeChild?.pediatricianName || ''
  );
  const [clinic, setClinic] = useState(
    primaryDoctor?.clinic || activeChild?.pediatricianClinic || ''
  );
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  useEffect(() => {
    if (visible && !pediatricianName) {
      setPediatricianName(primaryDoctor?.name || activeChild?.pediatricianName || '');
      setClinic(primaryDoctor?.clinic || activeChild?.pediatricianClinic || '');
    }
  }, [visible, primaryDoctor, activeChild, pediatricianName]);

  const handleSave = () => {
    if (!reason.trim()) return;

    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);

    addDoctorVisit({
      date,
      reason: reason.trim(),
      pediatricianName: pediatricianName.trim() || 'Pediatrician',
      clinic: clinic.trim() || 'Clinic',
      weightKg: isNaN(w) ? undefined : w,
      heightCm: isNaN(h) ? undefined : h,
      diagnosis: diagnosis.trim() || undefined,
      instructions: instructions.trim() || undefined,
      followUpDate: followUpDate.trim() || undefined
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
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close visit modal backdrop"
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Log Pediatrician Visit</Text>
              <Text style={styles.subtitle}>Doctor summary, diagnosis & care plan</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <KeyboardScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            extraHeight={0}
          >
            <DatePickerField
              label="Visit Date & Time"
              mode="datetime"
              value={date}
              onChange={(str) => setDate(str)}
            />

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Reason for Visit *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 15-Month Well Child Check, High Fever, Cough"
                placeholderTextColor={colors.onSurfaceVariant}
                value={reason}
                onChangeText={setReason}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Attending Doctor / Provider</Text>
              {doctors.length > 0 && (
                <View style={styles.doctorChipsRow}>
                  {doctors.map((doc) => {
                    const isSelected = pediatricianName === doc.name;
                    return (
                      <TouchableOpacity
                        key={doc.id}
                        style={[
                          styles.doctorChip,
                          isSelected && styles.doctorChipActive,
                        ]}
                        onPress={() => {
                          setPediatricianName(doc.name);
                          if (doc.clinic) setClinic(doc.clinic);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.doctorChipText,
                            isSelected && styles.doctorChipTextActive,
                          ]}
                        >
                          {doc.name} {doc.specialty ? `• ${doc.specialty}` : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
              <TextInput
                style={styles.input}
                placeholder="Doctor name"
                placeholderTextColor={colors.onSurfaceVariant}
                value={pediatricianName}
                onChangeText={setPediatricianName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Clinic or Medical Center</Text>
              <TextInput
                style={styles.input}
                placeholder="Clinic name"
                placeholderTextColor={colors.onSurfaceVariant}
                value={clinic}
                onChangeText={setClinic}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Vitals: Weight (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 10.4"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={weightKg}
                  onChangeText={setWeightKg}
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>Vitals: Height (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 78.5"
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="decimal-pad"
                  value={heightCm}
                  onChangeText={setHeightCm}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Doctor's Findings / Diagnosis"}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Clear lungs, throat healthy, teething molars visible"
                placeholderTextColor={colors.onSurfaceVariant}
                multiline
                numberOfLines={2}
                value={diagnosis}
                onChangeText={setDiagnosis}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{"Doctor's Advice & Instructions"}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Continue multivitamin, encourage cup drinking, recheck in 3 months"
                placeholderTextColor={colors.onSurfaceVariant}
                multiline
                numberOfLines={2}
                value={instructions}
                onChangeText={setInstructions}
              />
            </View>

            <DatePickerField
              label="Follow-up Date (Optional)"
              value={followUpDate}
              onChange={(str) => setFollowUpDate(str)}
              minimumDate={new Date()}
              placeholder="Select future checkup date"
            />
          </KeyboardScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, !reason.trim() && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!reason.trim()}
            >
              <Text style={styles.saveBtnText}>Save Visit Record</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      justifyContent: 'flex-end'
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '90%',
      paddingBottom: Platform.OS === 'ios' ? 28 : 16
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onSurface
    },
    subtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 2
    },
    closeBtn: {
      padding: 6
    },
    body: {
      flexShrink: 1
    },
    bodyContent: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 24
    },
    fieldGroup: {
      marginBottom: 14
    },
    row: {
      flexDirection: 'row',
      gap: 12
    },
    label: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      marginBottom: 6,
      textTransform: 'uppercase'
    },
    doctorChipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 8,
    },
    doctorChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      backgroundColor: colors.surfaceVariant,
    },
    doctorChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    doctorChipText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '500',
    },
    doctorChipTextActive: {
      color: colors.onPrimary,
      fontWeight: '700',
    },
    input: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.onSurface
    },
    textArea: {
      height: 60,
      textAlignVertical: 'top'
    },
    footer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      gap: 12
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant
    },
    cancelBtnText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurfaceVariant
    },
    saveBtn: {
      flex: 2,
      paddingVertical: 14,
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: colors.primary
    },
    saveBtnDisabled: {
      opacity: 0.5
    },
    saveBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary
    }
  });
