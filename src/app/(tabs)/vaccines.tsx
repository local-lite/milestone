import { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { Badge } from '../../components/Badge';
import { VACCINES_CATALOG } from '../../constants/vaccinesData';
import { AdministerVaccineModal } from '../../components/AdministerVaccineModal';
import { VaccineDefinition, VaccineStatus, ChildVaccineRecord } from '../../types';

export default function VaccinesScreen() {
  const { activeChild, activeAge, vaccineRecords, colors, isDark } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | 'due' | 'completed' | 'upcoming'>('all');
  const [selectedVaccine, setSelectedVaccine] = useState<VaccineDefinition | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Map each vaccine definition with child's record
  const vaccinesWithStatus = useMemo(() => {
    return VACCINES_CATALOG.map((v) => {
      const rec = vaccineRecords.find((r) => r.vaccineId === v.id);
      let status: VaccineStatus = rec?.status || 'upcoming';

      // If not yet completed, compute due / delayed / upcoming dynamically from child's age
      if (status !== 'completed') {
        const childAgeMonths = activeAge.totalMonths;
        if (childAgeMonths >= v.dueAgeMonths + 2) {
          status = 'delayed';
        } else if (childAgeMonths >= v.dueAgeMonths) {
          status = 'due';
        } else {
          status = 'upcoming';
        }
      }

      // Estimate due date from child birthDate
      let estimatedDueDate = '';
      if (activeChild?.birthDate) {
        const b = new Date(activeChild.birthDate);
        const due = new Date(b.getFullYear(), b.getMonth() + v.dueAgeMonths, b.getDate());
        estimatedDueDate = due.toISOString().split('T')[0];
      }

      return {
        definition: v,
        record: rec,
        status,
        estimatedDueDate,
      };
    });
  }, [vaccineRecords, activeChild, activeAge.totalMonths]);

  // Statistics
  const totalCount = vaccinesWithStatus.length;
  const completedCount = vaccinesWithStatus.filter((v) => v.status === 'completed').length;
  const dueCount = vaccinesWithStatus.filter((v) => v.status === 'due' || v.status === 'delayed').length;
  const upcomingCount = vaccinesWithStatus.filter((v) => v.status === 'upcoming').length;
  const percentCompleted = Math.round((completedCount / totalCount) * 100);

  // Filter by active tab
  const filteredList = useMemo(() => {
    if (activeTab === 'all') return vaccinesWithStatus;
    if (activeTab === 'due') return vaccinesWithStatus.filter((v) => v.status === 'due' || v.status === 'delayed');
    if (activeTab === 'completed') return vaccinesWithStatus.filter((v) => v.status === 'completed');
    if (activeTab === 'upcoming') return vaccinesWithStatus.filter((v) => v.status === 'upcoming');
    return vaccinesWithStatus;
  }, [vaccinesWithStatus, activeTab]);

  const handleOpenAdminister = (vaccine: VaccineDefinition) => {
    setSelectedVaccine(vaccine);
    setModalOpen(true);
  };

  const getStatusBadge = (status: VaccineStatus) => {
    switch (status) {
      case 'completed':
        return <Badge label="✅ Completed" variant="success" size="sm" />;
      case 'due':
        return <Badge label="⚠️ Due Now" variant="warning" size="sm" />;
      case 'delayed':
        return <Badge label="⏸ Delayed" variant="danger" size="sm" />;
      case 'upcoming':
      default:
        return <Badge label="📅 Upcoming" variant="neutral" size="sm" />;
    }
  };

  const selectedRecord: ChildVaccineRecord | undefined = useMemo(() => {
    if (!selectedVaccine) return undefined;
    return vaccineRecords.find((r) => r.vaccineId === selectedVaccine.id);
  }, [selectedVaccine, vaccineRecords]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />

      {!activeChild && (
        <View style={styles.noChildNotice}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.noChildNoticeText}>
            Add a child profile in the header or dashboard to view personalized immunization schedules.
          </Text>
        </View>
      )}

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* Immunization Progress Card */}
        <View style={[styles.summaryCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={[styles.summaryTitle, { color: colors.textPrimary }]}>CDC / WHO Immunization Schedule</Text>
              <Text style={[styles.summarySubtitle, { color: colors.textMuted }]}>
                {completedCount} of {totalCount} vaccinations administered
              </Text>
            </View>
            <View style={[styles.percentBadge, { backgroundColor: colors.tealLight }]}>
              <Text style={[styles.percentText, { color: colors.teal }]}>{percentCompleted}%</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressBar, { width: `${percentCompleted}%` }]} />
          </View>

          {/* Status Breakdown Chips */}
          <View style={styles.statusChipsRow}>
            <View style={styles.statusChipItem}>
              <View style={[styles.dot, { backgroundColor: THEME.colors.success }]} />
              <Text style={styles.chipLabel}>{completedCount} Completed</Text>
            </View>
            <View style={styles.statusChipItem}>
              <View style={[styles.dot, { backgroundColor: THEME.colors.warning }]} />
              <Text style={styles.chipLabel}>{dueCount} Due Now</Text>
            </View>
            <View style={styles.statusChipItem}>
              <View style={[styles.dot, { backgroundColor: THEME.colors.textMuted }]} />
              <Text style={styles.chipLabel}>{upcomingCount} Upcoming</Text>
            </View>
          </View>
        </View>

        {/* Tab Filters */}
        <View style={styles.tabsContainer}>
          {[
            { id: 'all', label: `All (${totalCount})` },
            { id: 'due', label: `Due Now (${dueCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
            { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabBtn, isSelected && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab.id as any)}
              >
                <Text style={[styles.tabBtnText, isSelected && styles.tabBtnTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Vaccines Cards List */}
        <View style={styles.vaccinesList}>
          {filteredList.map((item) => {
            const v = item.definition;
            const isCompleted = item.status === 'completed';
            const isDue = item.status === 'due';

            return (
              <View
                key={v.id}
                style={[
                  styles.vaccineCard,
                  isDue && styles.vaccineCardDue,
                ]}
              >
                <View style={styles.vaccineTop}>
                  <View style={styles.vaccineHeaderLeft}>
                    <View style={styles.codeBadge}>
                      <Text style={styles.codeBadgeText}>{v.code}</Text>
                    </View>
                    <View style={styles.nameBlock}>
                      <Text style={styles.vaccineName}>{v.name}</Text>
                      <Text style={styles.doseMeta}>
                        Dose {v.doseNumber} of {v.totalDoses} • Recommended at {v.dueAgeLabel}
                      </Text>
                    </View>
                  </View>
                  {getStatusBadge(item.status)}
                </View>

                {/* Description & Target Disease */}
                <Text style={styles.vaccineDesc}>{v.description}</Text>

                {/* Administered Details or Due Date banner */}
                {isCompleted && item.record?.administeredDate ? (
                  <View style={styles.adminDetailsBox}>
                    <Ionicons name="checkmark-done" size={15} color={THEME.colors.success} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.adminDateText}>
                        Given on {item.record.administeredDate}
                        {item.record.clinic ? ` at ${item.record.clinic}` : ''}
                      </Text>
                      {item.record.batchLot ? (
                        <Text style={styles.adminLotText}>Lot: {item.record.batchLot}</Text>
                      ) : null}
                    </View>
                  </View>
                ) : isDue ? (
                  <View style={styles.dueAlertBox}>
                    <Ionicons name="time" size={15} color={THEME.colors.warning} />
                    <Text style={styles.dueAlertText}>
                      Due for immunization now (Recommended {v.dueAgeLabel})
                    </Text>
                  </View>
                ) : null}

                {/* Update Action Button */}
                <TouchableOpacity
                  style={styles.updateRecordBtn}
                  onPress={() => handleOpenAdminister(v)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={isCompleted ? 'create-outline' : 'shield-checkmark-outline'}
                    size={16}
                    color={THEME.colors.primary}
                  />
                  <Text style={styles.updateRecordBtnText}>
                    {isCompleted ? 'Edit Administration Details' : 'Record Vaccination Dose'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Administer Modal */}
      <AdministerVaccineModal
        visible={modalOpen}
        vaccine={selectedVaccine}
        existingRecord={selectedRecord}
        onClose={() => {
          setModalOpen(false);
          setSelectedVaccine(null);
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
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  summaryCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
    marginBottom: 16,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  summarySubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  percentBadge: {
    backgroundColor: THEME.colors.tealLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  percentText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '800',
    color: THEME.colors.teal,
  },
  progressTrack: {
    height: 8,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    backgroundColor: THEME.colors.teal,
    borderRadius: 4,
  },
  statusChipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusChipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipLabel: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    fontWeight: '500',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 3,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: THEME.radii.sm,
  },
  tabBtnActive: {
    backgroundColor: THEME.colors.cardBackground,
    ...THEME.shadows.subtle,
  },
  tabBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  tabBtnTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
  vaccinesList: {
    gap: 12,
  },
  vaccineCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  vaccineCardDue: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF5',
  },
  vaccineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  vaccineHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  codeBadge: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: THEME.radii.md,
  },
  codeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  nameBlock: {
    flex: 1,
  },
  vaccineName: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  doseMeta: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  vaccineDesc: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  adminDetailsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.successLight,
    borderRadius: THEME.radii.md,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  adminDateText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.success,
  },
  adminLotText: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 1,
  },
  dueAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: THEME.radii.md,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  dueAlertText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
    flex: 1,
  },
  updateRecordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  updateRecordBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  noChildNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    borderRadius: THEME.radii.md,
    gap: 8,
  },
  noChildNoticeText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.primary,
    fontWeight: '600',
  },
});
