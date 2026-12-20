import Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  generateAndShareMedicalReportPdf,
  printMedicalReport,
} from '../services/pdfReportService';
import { ModalSheet } from './ModalSheet';

interface MedicalReportModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MedicalReportModal: React.FC<MedicalReportModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    activeChild,
    activeAge,
    growthRecords,
    vaccineRecords,
    medications,
    milestoneRecords,
    teethRecords,
    doctorVisits,
    symptomLogs,
    doctors,
    primaryDoctor,
    colors,
  } = useApp();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!activeChild) return null;

  const reportData = {
    child: activeChild,
    age: activeAge,
    growthRecords: growthRecords.filter((g) => g.childId === activeChild.id),
    vaccineRecords,
    medications: medications.filter((m) => m.childId === activeChild.id),
    milestoneRecords,
    teethRecords,
    doctorVisits: doctorVisits.filter((v) => v.childId === activeChild.id),
    symptomLogs: symptomLogs.filter((s) => s.childId === activeChild.id),
    doctors,
  };

  const completedVaccines = vaccineRecords.filter(
    (v) => v.status === 'completed',
  ).length;
  const achievedMilestones = milestoneRecords.filter(
    (m) => m.status === 'achieved',
  ).length;
  const eruptedTeeth = teethRecords.filter((t) => t.isErupted).length;

  const runAction = async (mode: 'share' | 'print') => {
    const setBusy = mode === 'share' ? setIsGenerating : setIsPrinting;
    setBusy(true);
    try {
      if (mode === 'share') await generateAndShareMedicalReportPdf(reportData);
      else await printMedicalReport(reportData);
    } catch (err: any) {
      Alert.alert(
        mode === 'share' ? 'PDF Export Failed' : 'Print Failed',
        err?.message || 'Could not create the health summary.',
      );
    } finally {
      setBusy(false);
    }
  };

  const summaryItems = [
    {
      icon: 'shield-checkmark-outline',
      label: 'Vaccines',
      value: `${completedVaccines} completed`,
    },
    {
      icon: 'sparkles-outline',
      label: 'Milestones',
      value: `${achievedMilestones} achieved`,
    },
    {
      icon: 'trending-up-outline',
      label: 'Growth Logs',
      value: `${reportData.growthRecords.length} saved`,
    },
    {
      icon: 'happy-outline',
      label: 'Baby Teeth',
      value: `${eruptedTeeth} / 20 in`,
    },
    {
      icon: 'medkit-outline',
      label: 'Medicines',
      value: `${reportData.medications.length} tracked`,
    },
    {
      icon: 'calendar-outline',
      label: 'Doctor Visits',
      value: `${reportData.doctorVisits.length} logged`,
    },
  ] as const;

  return (
    <ModalSheet
      visible={visible}
      title="Health Summary Report"
      subtitle={`${activeChild.name} • ${activeAge.formatted}`}
      onClose={onClose}
      footer={
        <View
          style={[styles.footer, { borderTopColor: colors.outlineVariant }]}
        >
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              { backgroundColor: colors.surfaceVariant },
            ]}
            onPress={() => void runAction('print')}
            disabled={isGenerating || isPrinting}
          >
            {isPrinting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons
                  name="print-outline"
                  size={18}
                  color={colors.onSurface}
                />
                <Text
                  style={[styles.secondaryText, { color: colors.onSurface }]}
                >
                  Print
                </Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() => void runAction('share')}
            disabled={isGenerating || isPrinting}
          >
            {isGenerating ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <Ionicons
                  name="share-outline"
                  size={18}
                  color={colors.onPrimary}
                />
                <Text style={[styles.primaryText, { color: colors.onPrimary }]}>
                  Share PDF
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View
        style={[
          styles.banner,
          {
            backgroundColor: colors.primaryContainer,
            borderColor: colors.primary,
          },
        ]}
      >
        <Ionicons name="document-text" size={22} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontWeight: '700',
              fontSize: 14,
              color: colors.onPrimaryContainer,
            }}
          >
            Doctor-Ready PDF Summary
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: colors.onPrimaryContainer,
              marginTop: 2,
            }}
          >
            Includes {activeChild.name}’s growth, vaccines, milestones,
            medicines, and visit notes
            {primaryDoctor ? ` • Primary doctor: ${primaryDoctor.name}` : ''}.
          </Text>
        </View>
      </View>

      <View style={styles.grid}>
        {summaryItems.map((item) => (
          <View
            key={item.label}
            style={[
              styles.statTile,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <Ionicons name={item.icon} size={18} color={colors.primary} />
            <Text
              style={{
                fontSize: 12,
                color: colors.onSurfaceVariant,
                marginTop: 4,
              }}
            >
              {item.label}
            </Text>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: colors.onSurface,
              }}
            >
              {item.value}
            </Text>
          </View>
        ))}
      </View>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 2,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
