import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import {
  generateAndShareMedicalReportPdf,
  printMedicalReport,
} from '../services/pdfReportService';

interface MedicalReportModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MedicalReportModal: React.FC<MedicalReportModalProps> = ({
  visible,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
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
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!activeChild) return null;

  const childGrowth = growthRecords.filter((g) => g.childId === activeChild.id);
  const childMeds = medications.filter((m) => m.childId === activeChild.id);
  const childVisits = doctorVisits.filter((v) => v.childId === activeChild.id);
  const childSymptoms = symptomLogs.filter((s) => s.childId === activeChild.id);

  const reportData = {
    child: activeChild,
    age: activeAge,
    growthRecords: childGrowth,
    vaccineRecords,
    medications: childMeds,
    milestoneRecords,
    teethRecords,
    doctorVisits: childVisits,
    symptomLogs: childSymptoms,
    doctors,
  };

  const handleSharePdf = async () => {
    setIsGenerating(true);
    try {
      await generateAndShareMedicalReportPdf(reportData);
    } catch (err: any) {
      console.warn('PDF Generation error:', err);
      Alert.alert(
        'PDF Generation Failed',
        err?.message || 'Could not compile child medical report.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await printMedicalReport(reportData);
    } catch (err: any) {
      console.warn('Print error:', err);
      Alert.alert(
        'Printing Failed',
        err?.message || 'Could not send document to printer.',
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const completedVaccines = vaccineRecords.filter(
    (v) => v.status === 'completed',
  ).length;
  const achievedMilestones = milestoneRecords.filter(
    (m) => m.status === 'achieved',
  ).length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close medical report modal"
        />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title}>Generate Medical Dossier</Text>
              <Text style={styles.subtitle}>
                Export full pediatric clinical report in styled PDF
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Close medical report modal"
            >
              <Ionicons
                name="close"
                size={24}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollList}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            bounces={true}
          >
            {/* Child Summary Hero Card */}
            <View style={styles.heroCard}>
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: activeChild.avatarColor || colors.primary,
                  },
                ]}
              >
                <Text style={styles.avatarText}>
                  {activeChild.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.heroMeta}>
                <Text style={styles.heroName}>{activeChild.name}</Text>
                <Text style={styles.heroSubtitle}>
                  {activeChild.gender === 'boy'
                    ? '👦'
                    : activeChild.gender === 'girl'
                      ? '👧'
                      : '✨'}{' '}
                  {activeAge.formatted} • Born {activeChild.birthDate}
                </Text>
                {primaryDoctor?.name || activeChild.pediatricianName ? (
                  <Text style={styles.heroPediatrician}>
                    Family Doctor:{' '}
                    {primaryDoctor?.name || activeChild.pediatricianName}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Metrics Breakdown */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{childGrowth.length}</Text>
                <Text style={styles.metricLabel}>Growth Checks</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{completedVaccines}</Text>
                <Text style={styles.metricLabel}>Vaccines</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{achievedMilestones}</Text>
                <Text style={styles.metricLabel}>Milestones</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricVal}>{childMeds.length}</Text>
                <Text style={styles.metricLabel}>Prescriptions</Text>
              </View>
            </View>

            {/* Included Sections List */}
            <View style={styles.sectionsCard}>
              <Text style={styles.sectionsCardTitle}>
                Included in Clinical Dossier
              </Text>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  Demographics, allergies & primary care contacts
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  Anthropometric growth table (weight, height, head circ.)
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  ACIP & WHO immunization administration history
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  Active & past medications with dosage timelines
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  CDC & AAP revised milestone surveillance
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  Primary dentition & tooth eruption chronology
                </Text>
              </View>
              <View style={styles.includedRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.includedText}>
                  Doctor visits, diagnoses, and caregiver symptom logs
                </Text>
              </View>
            </View>

            {/* PDF Format Badge */}
            <View style={styles.badgeFormatRow}>
              <View style={styles.formatPill}>
                <Ionicons
                  name="document-text"
                  size={14}
                  color={colors.primary}
                />
                <Text style={styles.formatPillText}>
                  A4 Executive Clinical Format
                </Text>
              </View>
              <Text style={styles.formatSubText}>
                Ready for pediatrician consultation & school enrollment
              </Text>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionsBar}>
            <TouchableOpacity
              style={[
                styles.primaryShareBtn,
                { backgroundColor: colors.primary },
              ]}
              onPress={handleSharePdf}
              activeOpacity={0.8}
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
                  <Text
                    style={[
                      styles.primaryShareBtnText,
                      { color: colors.onPrimary },
                    ]}
                  >
                    Generate & Share PDF
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.printBtn, { borderColor: colors.outlineVariant }]}
              onPress={handlePrint}
              activeOpacity={0.7}
              disabled={isGenerating || isPrinting}
            >
              {isPrinting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Ionicons
                    name="print-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.printBtnText, { color: colors.primary }]}
                  >
                    Print
                  </Text>
                </>
              )}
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
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: '85%',
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    headerTextCol: {
      flex: 1,
      paddingRight: 12,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.onSurface,
      letterSpacing: -0.2,
    },
    subtitle: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    closeBtn: {
      padding: 6,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollList: {
      marginTop: 12,
      maxHeight: 460,
    },
    scrollContent: {
      paddingBottom: 16,
      gap: 12,
    },
    heroCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      gap: 14,
    },
    avatar: {
      width: 50,
      height: 50,
      borderRadius: 25,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    heroMeta: {
      flex: 1,
    },
    heroName: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.onSurface,
    },
    heroSubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    heroPediatrician: {
      fontSize: 11,
      color: colors.primary,
      marginTop: 2,
      fontWeight: '600',
    },
    metricsGrid: {
      flexDirection: 'row',
      gap: 8,
    },
    metricBox: {
      flex: 1,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 6,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    metricVal: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.onSurface,
    },
    metricLabel: {
      fontSize: 9,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      marginTop: 2,
    },
    sectionsCard: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      gap: 8,
    },
    sectionsCardTitle: {
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      color: colors.onSurfaceVariant,
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    includedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    includedText: {
      fontSize: 12,
      color: colors.onSurface,
      flex: 1,
    },
    badgeFormatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 4,
    },
    formatPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
    },
    formatPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary,
    },
    formatSubText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      flex: 1,
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
    },
    primaryShareBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 14,
      borderRadius: 14,
    },
    primaryShareBtnText: {
      fontSize: 14,
      fontWeight: '700',
    },
    printBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 14,
      borderWidth: 1,
      backgroundColor: colors.surface,
    },
    printBtnText: {
      fontSize: 14,
      fontWeight: '600',
    },
  });
