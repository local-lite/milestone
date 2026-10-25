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
import { Badge } from '../../components/Badge';
import { HeaderBar } from '../../components/HeaderBar';
import { LogGrowthModal } from '../../components/LogGrowthModal';
import { LogMedicationModal } from '../../components/LogMedicationModal';
import { LogVisitModal } from '../../components/LogVisitModal';
import { AddChildModal } from '../../components/AddChildModal';
import { StatCard } from '../../components/StatCard';
import { MILESTONES_CATALOG } from '../../constants/milestonesData';
import { THEME } from '../../constants/theme';
import { VACCINES_CATALOG } from '../../constants/vaccinesData';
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
    currentUser,
    addChild,
    colors,
    isDark,
  } = useApp();

  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [addChildModalOpen, setAddChildModalOpen] = useState(false);

  // Compute milestone statistics
  const totalMilestones = MILESTONES_CATALOG.length;
  const achievedMilestones = milestoneRecords.filter((m) => m.status === 'achieved').length;
  const milestonePercent = Math.round((achievedMilestones / totalMilestones) * 100);

  // Compute vaccine stats & next due matching ACIP/WHO guidelines
  const currentMonths = activeAge.totalMonths;
  const vaccineStatusList = useMemo(() => {
    return VACCINES_CATALOG.map((v) => {
      const rec = vaccineRecords.find((r) => r.vaccineId === v.id);
      const isCompleted = rec?.status === 'completed';
      const isDelayed = !isCompleted && currentMonths >= v.dueAgeMonths + 2;
      const isDue = !isCompleted && currentMonths >= v.dueAgeMonths && currentMonths < v.dueAgeMonths + 2;
      const isUpcoming = !isCompleted && currentMonths < v.dueAgeMonths;
      return {
        ...v,
        record: rec,
        isCompleted,
        isDelayed,
        isDue,
        isUpcoming,
      };
    });
  }, [vaccineRecords, currentMonths]);

  const completedVaccineCount = vaccineStatusList.filter((v) => v.isCompleted).length;
  const dueOrOverdueVaccines = vaccineStatusList.filter((v) => v.isDue || v.isDelayed);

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
  const latestGrowth = growthRecords.length > 0 ? growthRecords[growthRecords.length - 1] : null;

  // Latest Visit
  const latestVisit = doctorVisits[0];

  const handleCallDoctor = () => {
    if (!activeChild?.pediatricianPhone) {
      Alert.alert('No Phone Number', 'Please update the child profile with a pediatrician phone number.');
      return;
    }
    Linking.openURL(`tel:${activeChild.pediatricianPhone}`);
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

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Hero Banner */}
        {!activeChild ? (
          <View style={[styles.emptyHeroCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
            <View style={[styles.emptyHeroIconBadge, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="sparkles" size={26} color={colors.primary} />
            </View>
            <Text style={[styles.emptyHeroTitle, { color: colors.textPrimary }]}>
              Welcome, {currentUser?.name?.split(' ')[0] || 'Parent'}!
            </Text>
            <Text style={[styles.emptyHeroDesc, { color: colors.textSecondary }]}>
              Your private clinical health vault is active. Add your child profile to begin tracking CDC developmental milestones, ACIP vaccination timelines, and pediatric vitals.
            </Text>
            <TouchableOpacity
              style={styles.emptyHeroBtn}
              onPress={() => setAddChildModalOpen(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.emptyHeroBtnText}>Add Child Profile</Text>
            </TouchableOpacity>
          </View>
        ) : (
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
                <Text style={styles.heroStatNum}>{latestGrowth?.weightKg ? `${latestGrowth.weightKg} kg` : '—'}</Text>
                <Text style={styles.heroStatLabel}>Latest Weight</Text>
              </View>
            </View>
          </View>
        )}

        {/* Quick Action Buttons */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
        </View>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
            onPress={() => handleQuickAction(() => setGrowthModalOpen(true))}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="scale-outline" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Log Vitals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
            onPress={() => handleQuickAction(() => setMedModalOpen(true))}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.tealLight }]}>
              <Ionicons name="medkit-outline" size={20} color={colors.teal} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Add Med</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
            onPress={() => handleQuickAction(() => setVisitModalOpen(true))}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.purpleLight }]}>
              <Ionicons name="calendar-outline" size={20} color={colors.purple} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Log Visit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/milestones')}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconBox, { backgroundColor: colors.successLight }]}>
              <Ionicons name="ribbon-outline" size={20} color={colors.success} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>Milestones</Text>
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
                color={nextVaccineDef.isDelayed ? THEME.colors.danger : THEME.colors.warning}
              />
            </View>
            <View style={styles.alertContent}>
              <View style={styles.alertTopRow}>
                <Text
                  style={[
                    styles.alertHeaderLabel,
                    nextVaccineDef.isDelayed && styles.alertHeaderLabelDelayed,
                  ]}
                  numberOfLines={1}
                >
                  {nextVaccineDef.isDelayed ? 'Overdue Immunization' : 'Vaccine Due Now'}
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
                Dose {nextVaccineDef.doseNumber} of {nextVaccineDef.totalDoses} • Target: {nextVaccineDef.dueAgeLabel}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.colors.textMuted} />
          </TouchableOpacity>
        ) : (
          <View style={styles.healthyBanner}>
            <Ionicons name="checkmark-circle" size={22} color={THEME.colors.success} />
            <Text style={styles.healthyBannerText}>All scheduled vaccinations are up to date</Text>
          </View>
        )) : null}

        {/* 2x2 Key Metric Dashboard Cards */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Health Overview</Text>
          <Text style={styles.sectionSubtitle}>Tap card to view details</Text>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Development"
            value={`${milestonePercent}%`}
            subtitle={`${achievedMilestones} of ${totalMilestones} milestones`}
            iconName="ribbon-outline"
            iconColor={THEME.colors.primary}
            iconBgColor={THEME.colors.primaryLight}
            onPress={() => router.push('/(tabs)/milestones')}
          />
          <StatCard
            title="Vaccines"
            value={`${completedVaccineCount}`}
            subtitle={`${dueOrOverdueVaccines.length} pending / due`}
            iconName="shield-checkmark-outline"
            iconColor={THEME.colors.teal}
            iconBgColor={THEME.colors.tealLight}
            onPress={() => router.push('/(tabs)/vaccines')}
          />
        </View>

        <View style={[styles.statsGrid, { marginTop: 12 }]}>
          <StatCard
            title="Active Meds"
            value={activeMeds.length}
            subtitle={activeMeds.length > 0 ? activeMeds[0].name : 'No active prescriptions'}
            iconName="medkit-outline"
            iconColor={THEME.colors.purple}
            iconBgColor={THEME.colors.purpleLight}
            onPress={() => router.push('/(tabs)/health')}
          />
          <StatCard
            title="Last Checkup"
            value={latestVisit ? latestVisit.date.split('-').slice(1).join('/') : 'None'}
            subtitle={latestVisit ? latestVisit.reason : 'Record well-child visit'}
            iconName="calendar-outline"
            iconColor={THEME.colors.success}
            iconBgColor={THEME.colors.successLight}
            onPress={() => router.push('/(tabs)/care')}
          />
        </View>

        {/* Active Medications Quick Dose Row */}
        {activeMeds.length > 0 && (
          <View style={styles.cardSection}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardSectionTitle}>Ongoing Medications & Supplements</Text>
                <Text style={styles.cardSectionSubtitle}>{activeMeds.length} currently active</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/(tabs)/health')}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {activeMeds.map((med) => (
              <View key={med.id} style={styles.medItem}>
                <View style={styles.medIconBox}>
                  <Ionicons name="medical" size={18} color={THEME.colors.teal} />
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

        {/* Pediatrician & Emergency Contact Card */}
        <View style={styles.cardSection}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardSectionTitle}>Primary Pediatrician</Text>
              <Text style={styles.cardSectionSubtitle}>Clinical contact details</Text>
            </View>
          </View>

          <View style={styles.doctorCard}>
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorName}>
                {activeChild?.pediatricianName || 'Dr. Mitchell, MD'}
              </Text>
              <Text style={styles.doctorClinic}>
                {activeChild?.pediatricianClinic || 'St. Jude Pediatric Wellness Center'}
              </Text>
              <Text style={styles.doctorPhone}>
                {activeChild?.pediatricianPhone || '+1 (555) 234-5678'}
              </Text>
            </View>
            {activeChild?.pediatricianPhone && (
              <TouchableOpacity
                style={styles.callDoctorBtn}
                onPress={handleCallDoctor}
                activeOpacity={0.8}
              >
                <Ionicons name="call" size={18} color="#FFFFFF" />
                <Text style={styles.callDoctorText}>Call</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modals */}
      <LogGrowthModal visible={growthModalOpen} onClose={() => setGrowthModalOpen(false)} />
      <LogMedicationModal visible={medModalOpen} onClose={() => setMedModalOpen(false)} />
      <LogVisitModal visible={visitModalOpen} onClose={() => setVisitModalOpen(false)} />
      <AddChildModal
        visible={addChildModalOpen}
        onClose={() => setAddChildModalOpen(false)}
        onSubmit={(childData) => {
          addChild(childData);
          setAddChildModalOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  emptyHeroCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    padding: 24,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    marginBottom: 20,
    ...THEME.shadows.card,
  },
  emptyHeroIconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyHeroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyHeroDesc: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
    maxWidth: 320,
  },
  emptyHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: THEME.radii.lg,
    ...THEME.shadows.subtle,
  },
  emptyHeroBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroCard: {
    backgroundColor: '#0F172A',
    borderRadius: THEME.radii.xl,
    padding: 20,
    ...THEME.shadows.card,
    marginBottom: 20,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  heroGreeting: {
    fontSize: THEME.typography.sizes.xs,
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
  },
  heroName: {
    fontSize: THEME.typography.sizes.xl,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  ageBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: '#334155',
  },
  ageBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38BDF8',
  },
  heroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: THEME.radii.lg,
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
    color: '#FFFFFF',
  },
  heroStatLabel: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#334155',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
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
    color: THEME.colors.textSecondary,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: THEME.radii.lg,
    padding: 14,
    marginBottom: 18,
    gap: 12,
  },
  alertBannerDelayed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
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
    color: '#92400E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  alertHeaderLabelDelayed: {
    color: THEME.colors.danger,
  },
  alertTitle: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 2,
  },
  alertDesc: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
  },
  healthyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.successLight,
    borderRadius: THEME.radii.lg,
    padding: 12,
    marginBottom: 18,
    gap: 8,
  },
  healthyBannerText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.success,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  cardSection: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginTop: 18,
    ...THEME.shadows.subtle,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardSectionTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  cardSectionSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
  },
  viewAllText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  medItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.divider,
    gap: 10,
  },
  medIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medDetails: {
    flex: 1,
  },
  medName: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  medDose: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.lg,
    padding: 12,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  doctorClinic: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  doctorPhone: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  callDoctorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
  },
  callDoctorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
