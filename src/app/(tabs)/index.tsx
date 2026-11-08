import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AddChildModal } from '../../components/AddChildModal';
import { Badge } from '../../components/Badge';
import { HeaderBar } from '../../components/HeaderBar';
import { LogGrowthModal } from '../../components/LogGrowthModal';
import { LogMedicationModal } from '../../components/LogMedicationModal';
import { LogVisitModal } from '../../components/LogVisitModal';
import { MedicalReportModal } from '../../components/MedicalReportModal';
import { StatCard } from '../../components/StatCard';
import { MILESTONES_CATALOG } from '../../constants/milestonesData';
import type { AppThemeColors } from '../../constants/theme';
import {
  getVaccineStatus,
  VACCINES_CATALOG,
} from '../../constants/vaccinesData';
import { useApp } from '../../context/AppContext';

export default function DashboardScreen() {
  const {
    activeChild,
    activeAge,
    milestoneRecords,
    vaccineRecords,
    medications,
    growthRecords,
    doctorVisits,
    doctors,
    primaryDoctor,
    addChild,
    colors,
  } = useApp();

  const styles = useMemo(() => createStyles(colors), [colors]);

  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [addChildModalOpen, setAddChildModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Compute milestone statistics
  const totalMilestones = MILESTONES_CATALOG.length;
  const achievedMilestones = milestoneRecords.filter(
    (m) => m.status === 'achieved',
  ).length;
  const milestonePercent = Math.round(
    (achievedMilestones / totalMilestones) * 100,
  );

  // Compute vaccine stats & next due matching ACIP/WHO guidelines
  const currentMonths = activeAge.totalMonths;
  const vaccineStatusList = useMemo(() => {
    return VACCINES_CATALOG.map((v) => {
      const rec = vaccineRecords.find((r) => r.vaccineId === v.id);
      const status = getVaccineStatus(v.dueAgeMonths, currentMonths, rec);
      return {
        ...v,
        record: rec,
        status,
        isCompleted: status === 'completed',
        isDelayed: status === 'delayed',
        isDue: status === 'due',
        isUpcoming: status === 'upcoming',
      };
    });
  }, [vaccineRecords, currentMonths]);

  const completedVaccineCount = vaccineStatusList.filter(
    (v) => v.isCompleted,
  ).length;
  const dueOrOverdueVaccines = vaccineStatusList.filter(
    (v) => v.isDue || v.isDelayed,
  );

  // Prioritize overdue (delayed) doses first, then due doses, ordered by age
  const nextVaccineDef = useMemo(() => {
    const list = [...dueOrOverdueVaccines].sort((a, b) => {
      if (a.isDelayed && !b.isDelayed) return -1;
      if (!a.isDelayed && b.isDelayed) return 1;
      return a.dueAgeMonths - b.dueAgeMonths;
    });
    return list[0] || null;
  }, [dueOrOverdueVaccines]);

  // Active medications
  const activeMeds = medications.filter((m) => m.isActive);

  // Latest Growth (records are chronological ascending, so last item is most recent)
  const latestGrowth =
    growthRecords.length > 0 ? growthRecords[growthRecords.length - 1] : null;

  // Latest Visit
  const latestVisit = doctorVisits[0];
  const currentDoctor = primaryDoctor || doctors[0];

  const handleCallDoctor = () => {
    const phone = currentDoctor?.phone || activeChild?.pediatricianPhone;
    if (!phone) {
      Alert.alert(
        'No Phone Number',
        'Please add a phone number for your family doctor.',
      );
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleQuickAction = (action: () => void) => {
    if (!activeChild) {
      setAddChildModalOpen(true);
      return;
    }
    action();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Banner */}
        {activeChild && (
          <View style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <View>
                <Text style={styles.heroGreeting}>Health & Growth Profile</Text>
                <Text style={styles.heroName}>{activeChild.name}</Text>
              </View>
              <View style={styles.ageBadge}>
                <Text style={styles.ageBadgeText}>{activeAge.formatted}</Text>
              </View>
            </View>

            {/* Key Metric Chips */}
            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatNum}>{achievedMilestones}</Text>
                <Text style={styles.heroStatLabel}>Milestones Met</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatNum}>{completedVaccineCount}</Text>
                <Text style={styles.heroStatLabel}>Vaccines Done</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatNum}>
                  {latestGrowth?.weightKg ? `${latestGrowth.weightKg} kg` : '—'}
                </Text>
                <Text style={styles.heroStatLabel}>Latest Weight</Text>
              </View>
            </View>

            {/* Export Full Clinical PDF Report */}
            <TouchableOpacity
              style={[
                styles.heroReportBtn,
                { backgroundColor: colors.surfaceVariant },
              ]}
              onPress={() => setReportModalOpen(true)}
              activeOpacity={0.75}
            >
              <View style={styles.heroReportBtnLeft}>
                <Ionicons
                  name="document-text"
                  size={16}
                  color={colors.primary}
                />
                <Text
                  style={[
                    styles.heroReportBtnText,
                    { color: colors.onSurface },
                  ]}
                >
                  Export Full Medical Record (PDF)
                </Text>
              </View>
              <View
                style={[
                  styles.heroReportBadge,
                  { backgroundColor: colors.primaryContainer },
                ]}
              >
                <Ionicons
                  name="arrow-forward"
                  size={12}
                  color={colors.primary}
                  style={{ marginLeft: 3 }}
                />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Action Buttons */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
            Quick Actions
          </Text>
        </View>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
            onPress={() => handleQuickAction(() => setGrowthModalOpen(true))}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.actionIconBox,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Ionicons name="scale-outline" size={20} color={colors.primary} />
            </View>
            <Text
              style={[styles.actionBtnText, { color: colors.onSurfaceVariant }]}
            >
              Log Vitals
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
            onPress={() => handleQuickAction(() => setMedModalOpen(true))}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.actionIconBox,
                { backgroundColor: colors.tertiaryContainer },
              ]}
            >
              <Ionicons
                name="medkit-outline"
                size={20}
                color={colors.tertiary}
              />
            </View>
            <Text
              style={[styles.actionBtnText, { color: colors.onSurfaceVariant }]}
            >
              Add Med
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
            onPress={() => handleQuickAction(() => setVisitModalOpen(true))}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.actionIconBox,
                { backgroundColor: colors.secondaryContainer },
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={colors.secondary}
              />
            </View>
            <Text
              style={[styles.actionBtnText, { color: colors.onSurfaceVariant }]}
            >
              Log Visit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
            onPress={() => router.push('/(tabs)/milestones')}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.actionIconBox,
                { backgroundColor: colors.successContainer },
              ]}
            >
              <Ionicons
                name="ribbon-outline"
                size={20}
                color={colors.success}
              />
            </View>
            <Text
              style={[styles.actionBtnText, { color: colors.onSurfaceVariant }]}
            >
              Milestones
            </Text>
          </TouchableOpacity>
        </View>

        {/* Clinical Priority Alert (Due Vaccines) */}
        {activeChild ? (
          nextVaccineDef ? (
            <TouchableOpacity
              style={[
                styles.alertBanner,
                nextVaccineDef.isDelayed && styles.alertBannerDelayed,
              ]}
              onPress={() => router.push('/(tabs)/vaccines')}
              activeOpacity={0.8}
            >
              <View style={styles.alertIconCol}>
                <Ionicons
                  name={nextVaccineDef.isDelayed ? 'alert-circle' : 'calendar'}
                  size={24}
                  color={
                    nextVaccineDef.isDelayed ? colors.error : colors.warning
                  }
                />
              </View>
              <View style={styles.alertContent}>
                <View style={styles.alertTopRow}>
                  <Text
                    style={[
                      styles.alertHeaderLabel,
                      nextVaccineDef.isDelayed &&
                        styles.alertHeaderLabelDelayed,
                    ]}
                    numberOfLines={1}
                  >
                    {nextVaccineDef.isDelayed
                      ? 'Overdue Immunization'
                      : 'Vaccine Due Now'}
                  </Text>
                  <Badge
                    label={nextVaccineDef.isDelayed ? 'Delayed' : 'Due Now'}
                    variant={nextVaccineDef.isDelayed ? 'danger' : 'warning'}
                    size="sm"
                  />
                </View>
                <Text style={styles.alertTitle} numberOfLines={2}>
                  {nextVaccineDef.name}
                </Text>
                <Text style={styles.alertDesc}>
                  Dose {nextVaccineDef.doseNumber} of{' '}
                  {nextVaccineDef.totalDoses} • Target:{' '}
                  {nextVaccineDef.dueAgeLabel}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.healthyBanner}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={colors.success}
              />
              <Text style={styles.healthyBannerText}>
                All scheduled vaccinations are up to date
              </Text>
            </View>
          )
        ) : null}

        {/* 2x2 Key Metric Dashboard Cards */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Health Overview</Text>
          <Text style={styles.sectionSubtitle}>Tap card to view details</Text>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Development"
            value={activeChild ? `${milestonePercent}%` : '—'}
            subtitle={
              activeChild
                ? `${achievedMilestones} of ${totalMilestones} milestones`
                : 'No child selected'
            }
            iconName="ribbon-outline"
            iconColor={colors.primary}
            iconBgColor={colors.primaryContainer}
            onPress={() => router.push('/(tabs)/milestones')}
          />
          <StatCard
            title="Vaccines"
            value={activeChild ? `${completedVaccineCount}` : '—'}
            subtitle={
              activeChild
                ? `${dueOrOverdueVaccines.length} pending / due`
                : 'No child selected'
            }
            iconName="shield-checkmark-outline"
            iconColor={colors.tertiary}
            iconBgColor={colors.tertiaryContainer}
            onPress={() => router.push('/(tabs)/vaccines')}
          />
        </View>

        <View style={[styles.statsGrid, { marginTop: 12 }]}>
          <StatCard
            title="Active Meds"
            value={activeMeds.length}
            subtitle={
              activeMeds.length > 0
                ? activeMeds[0].name
                : 'No active prescriptions'
            }
            iconName="medkit-outline"
            iconColor={colors.secondary}
            iconBgColor={colors.secondaryContainer}
            onPress={() => router.push('/(tabs)/health')}
          />
          <StatCard
            title="Last Checkup"
            value={
              latestVisit
                ? latestVisit.date.split('-').slice(1).join('/')
                : 'None'
            }
            subtitle={
              latestVisit ? latestVisit.reason : 'Record well-child visit'
            }
            iconName="calendar-outline"
            iconColor={colors.success}
            iconBgColor={colors.successContainer}
            onPress={() => router.push('/(tabs)/care')}
          />
        </View>

        {/* Active Medications Quick Dose Row */}
        {activeMeds.length > 0 && (
          <View style={styles.cardSection}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardSectionTitle}>
                  Ongoing Medications & Supplements
                </Text>
                <Text style={styles.cardSectionSubtitle}>
                  {activeMeds.length} currently active
                </Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/(tabs)/health')}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {activeMeds.map((med) => (
              <View key={med.id} style={styles.medItem}>
                <View style={styles.medIconBox}>
                  <Ionicons name="medical" size={18} color={colors.tertiary} />
                </View>
                <View style={styles.medDetails}>
                  <Text style={styles.medName}>{med.name}</Text>
                  <Text style={styles.medDose}>
                    {med.dosage} • {med.frequency}
                  </Text>
                </View>
                <Badge label={med.route} variant="teal" size="sm" />
              </View>
            ))}
          </View>
        )}

        {/* Family Doctor Contact Card */}
        <View style={styles.cardSection}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardSectionTitle}>Family Doctor</Text>
              <Text style={styles.cardSectionSubtitle}>
                {currentDoctor
                  ? `${currentDoctor.specialty || 'Primary Provider'} • Household`
                  : 'Clinical contact details'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/care')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: colors.primary,
                  fontWeight: '600',
                }}
              >
                {doctors.length > 1
                  ? `All Doctors (${doctors.length})`
                  : 'Manage'}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.doctorCard}>
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorName}>
                {currentDoctor?.name ||
                  activeChild?.pediatricianName ||
                  'No Family Doctor Added'}
              </Text>
              <Text style={styles.doctorClinic}>
                {currentDoctor?.clinic ||
                  activeChild?.pediatricianClinic ||
                  'Add doctors in Care section'}
              </Text>
              {currentDoctor?.phone || activeChild?.pediatricianPhone ? (
                <Text style={styles.doctorPhone}>
                  {currentDoctor?.phone || activeChild?.pediatricianPhone}
                </Text>
              ) : null}
            </View>
            {currentDoctor?.phone || activeChild?.pediatricianPhone ? (
              <TouchableOpacity
                style={styles.callDoctorBtn}
                onPress={handleCallDoctor}
                activeOpacity={0.8}
              >
                <Ionicons name="call" size={18} color={colors.onPrimary} />
                <Text style={styles.callDoctorText}>Call</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.callDoctorBtn}
                onPress={() => router.push('/(tabs)/care')}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={18} color={colors.onPrimary} />
                <Text style={styles.callDoctorText}>Add</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modals */}
      <LogGrowthModal
        visible={growthModalOpen}
        onClose={() => setGrowthModalOpen(false)}
      />
      <LogMedicationModal
        visible={medModalOpen}
        onClose={() => setMedModalOpen(false)}
      />
      <LogVisitModal
        visible={visitModalOpen}
        onClose={() => setVisitModalOpen(false)}
      />
      <AddChildModal
        visible={addChildModalOpen}
        onClose={() => setAddChildModalOpen(false)}
        onSubmit={(childData) => {
          addChild(childData);
          setAddChildModalOpen(false);
        }}
      />
      <MedicalReportModal
        visible={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
      />
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    heroCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 10,
      elevation: 3,
      marginBottom: 20,
    },
    heroHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 16,
    },
    heroGreeting: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      fontWeight: '600',
    },
    heroName: {
      fontSize: 24,
      fontWeight: '800',
      color: colors.onSurface,
      marginTop: 2,
    },
    ageBadge: {
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 9999,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    ageBadgeText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primary,
    },
    heroStatsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 14,
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    heroStatItem: {
      alignItems: 'center',
      flex: 1,
    },
    heroStatNum: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.onSurface,
    },
    heroStatLabel: {
      fontSize: 10,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    heroDivider: {
      width: 1,
      height: 24,
      backgroundColor: colors.outlineVariant,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.onSurface,
    },
    sectionSubtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
    },
    actionsGrid: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 18,
    },
    actionBtn: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    actionIconBox: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    actionBtnText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    alertBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.warningContainer,
      borderWidth: 1,
      borderColor: colors.warning,
      borderRadius: 14,
      padding: 14,
      marginBottom: 18,
      gap: 12,
    },
    alertBannerDelayed: {
      backgroundColor: colors.errorContainer,
      borderColor: colors.error,
    },
    alertIconCol: {
      justifyContent: 'center',
    },
    alertContent: {
      flex: 1,
      minWidth: 0,
    },
    alertTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
      gap: 8,
    },
    alertHeaderLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.warning,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      flexShrink: 1,
    },
    alertHeaderLabelDelayed: {
      color: colors.error,
    },
    alertTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
      marginBottom: 2,
    },
    alertDesc: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
    },
    healthyBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.successContainer,
      borderRadius: 14,
      padding: 12,
      marginBottom: 18,
      gap: 8,
    },
    healthyBannerText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.success,
    },
    statsGrid: {
      flexDirection: 'row',
      gap: 12,
    },
    cardSection: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      marginTop: 18,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    cardSectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    cardSectionSubtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
    },
    viewAllText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.primary,
    },
    medItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
      gap: 10,
    },
    medIconBox: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.secondaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    medDetails: {
      flex: 1,
    },
    medName: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurface,
    },
    medDose: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    doctorCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 14,
      padding: 12,
    },
    doctorInfo: {
      flex: 1,
    },
    doctorName: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
    },
    doctorClinic: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    doctorPhone: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    callDoctorBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
    },
    callDoctorText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    heroReportBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
    },
    heroReportBtnLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    heroReportBtnText: {
      fontSize: 12,
      fontWeight: '700',
    },
    heroReportBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9999,
    },
  });
