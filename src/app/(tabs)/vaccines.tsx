import { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AppThemeColors } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/Badge';
import {
  getVaccineStatus,
  VACCINES_CATALOG,
} from '../../constants/vaccinesData';
import { AdministerVaccineModal } from '../../components/AdministerVaccineModal';
import type {
  VaccineDefinition,
  VaccineStatus,
  ChildVaccineRecord,
} from '../../types';

export default function VaccinesScreen() {
  const { activeChild, activeAge, vaccineRecords, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [activeTab, setActiveTab] = useState<
    'all' | 'due' | 'completed' | 'upcoming'
  >('all');
  const [selectedVaccine, setSelectedVaccine] =
    useState<VaccineDefinition | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Map each vaccine definition with child's record
  const vaccinesWithStatus = useMemo(() => {
    return VACCINES_CATALOG.map((v) => {
      const rec = vaccineRecords.find((r) => r.vaccineId === v.id);
      const status = getVaccineStatus(
        v.dueAgeMonths,
        activeAge.totalMonths,
        rec,
      );

      // Estimate due date from child birthDate
      let estimatedDueDate = '';
      if (activeChild?.birthDate) {
        const b = new Date(activeChild.birthDate);
        const due = new Date(
          b.getFullYear(),
          b.getMonth() + v.dueAgeMonths,
          b.getDate(),
        );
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
  const completedCount = vaccinesWithStatus.filter(
    (v) => v.status === 'completed',
  ).length;
  const dueCount = vaccinesWithStatus.filter(
    (v) => v.status === 'due' || v.status === 'delayed',
  ).length;
  const upcomingCount = vaccinesWithStatus.filter(
    (v) => v.status === 'upcoming',
  ).length;
  const percentCompleted = Math.round((completedCount / totalCount) * 100);

  // Filter by active tab
  const filteredList = useMemo(() => {
    if (activeTab === 'all') return vaccinesWithStatus;
    if (activeTab === 'due')
      return vaccinesWithStatus.filter(
        (v) => v.status === 'due' || v.status === 'delayed',
      );
    if (activeTab === 'completed')
      return vaccinesWithStatus.filter((v) => v.status === 'completed');
    if (activeTab === 'upcoming')
      return vaccinesWithStatus.filter((v) => v.status === 'upcoming');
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

      {activeChild ? (
        <>
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Immunization Progress Card */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <View style={styles.summaryTopRow}>
                <View>
                  <Text
                    style={[styles.summaryTitle, { color: colors.onSurface }]}
                  >
                    CDC / WHO Immunization Schedule
                  </Text>
                  <Text
                    style={[
                      styles.summarySubtitle,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    {completedCount} of {totalCount} vaccinations administered
                  </Text>
                </View>
                <View
                  style={[
                    styles.percentBadge,
                    { backgroundColor: colors.tertiaryContainer },
                  ]}
                >
                  <Text
                    style={[styles.percentText, { color: colors.tertiary }]}
                  >
                    {percentCompleted}%
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${percentCompleted}%` },
                  ]}
                />
              </View>

              {/* Status Breakdown Chips */}
              <View style={styles.statusChipsRow}>
                <View style={styles.statusChipItem}>
                  <View
                    style={[styles.dot, { backgroundColor: colors.success }]}
                  />
                  <Text style={styles.chipLabel}>
                    {completedCount} Completed
                  </Text>
                </View>
                <View style={styles.statusChipItem}>
                  <View
                    style={[styles.dot, { backgroundColor: colors.warning }]}
                  />
                  <Text style={styles.chipLabel}>{dueCount} Due Now</Text>
                </View>
                <View style={styles.statusChipItem}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: colors.onSurfaceVariant },
                    ]}
                  />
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
                    <Text
                      style={[
                        styles.tabBtnText,
                        isSelected && styles.tabBtnTextActive,
                      ]}
                    >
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
                    style={[styles.vaccineCard, isDue && styles.vaccineCardDue]}
                  >
                    <View style={styles.vaccineTop}>
                      <View style={styles.vaccineHeaderLeft}>
                        <View style={styles.codeBadge}>
                          <Text style={styles.codeBadgeText}>{v.code}</Text>
                        </View>
                        <View style={styles.nameBlock}>
                          <Text style={styles.vaccineName}>{v.name}</Text>
                          <Text style={styles.doseMeta}>
                            Dose {v.doseNumber} of {v.totalDoses} • Recommended
                            at {v.dueAgeLabel}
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
                        <Ionicons
                          name="checkmark-done"
                          size={15}
                          color={colors.success}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.adminDateText}>
                            Given on {item.record.administeredDate}
                            {item.record.clinic
                              ? ` at ${item.record.clinic}`
                              : ''}
                          </Text>
                          {item.record.batchLot ? (
                            <Text style={styles.adminLotText}>
                              Lot: {item.record.batchLot}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    ) : isDue ? (
                      <View style={styles.dueAlertBox}>
                        <Ionicons
                          name="time"
                          size={15}
                          color={colors.warning}
                        />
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
                        name={
                          isCompleted
                            ? 'create-outline'
                            : 'shield-checkmark-outline'
                        }
                        size={16}
                        color={colors.primary}
                      />
                      <Text style={styles.updateRecordBtnText}>
                        {isCompleted
                          ? 'Edit Administration Details'
                          : 'Record Vaccination Dose'}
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
        </>
      ) : (
        <EmptyState
          icon="shield-checkmark-outline"
          title="No child selected"
          message="Add a child or select a profile from the header to view the vaccine schedule."
        />
      )}
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    body: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
      marginBottom: 16,
    },
    summaryTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    summaryTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    summarySubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    percentBadge: {
      backgroundColor: colors.secondaryContainer,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 9999,
    },
    percentText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.secondary,
    },
    progressTrack: {
      height: 8,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 4,
      overflow: 'hidden',
      marginBottom: 12,
    },
    progressBar: {
      height: '100%',
      backgroundColor: colors.secondary,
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
      color: colors.onSurfaceVariant,
      fontWeight: '500',
    },
    tabsContainer: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 10,
      padding: 3,
      marginBottom: 16,
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 8,
      alignItems: 'center',
      borderRadius: 6,
    },
    tabBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    tabBtnText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    tabBtnTextActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    vaccinesList: {
      gap: 12,
    },
    vaccineCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    vaccineCardDue: {
      borderColor: colors.warning,
      backgroundColor: colors.warningContainer,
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
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 10,
    },
    codeBadgeText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.primary,
    },
    nameBlock: {
      flex: 1,
    },
    vaccineName: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    doseMeta: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    vaccineDesc: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      lineHeight: 18,
      marginBottom: 10,
    },
    adminDetailsBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.successContainer,
      borderRadius: 10,
      padding: 10,
      gap: 8,
      marginBottom: 10,
    },
    adminDateText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.success,
    },
    adminLotText: {
      fontSize: 11,
      color: colors.onSuccessContainer,
      marginTop: 1,
    },
    dueAlertBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.warningContainer,
      borderRadius: 10,
      padding: 10,
      gap: 8,
      marginBottom: 10,
    },
    dueAlertText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.warning,
      flex: 1,
    },
    updateRecordBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    updateRecordBtnText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.primary,
    },
  });
