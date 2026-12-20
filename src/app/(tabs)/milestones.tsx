import { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { AppThemeColors } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/Badge';
import { AGE_TIERS, MILESTONES_CATALOG } from '../../constants/milestonesData';
import type {
  MilestoneCategory,
  MilestoneDefinition,
  MilestoneStatus,
} from '../../types';
import { formatDateTime } from '../../utils/transform';

export default function MilestonesScreen() {
  const {
    activeChild,
    activeAge,
    milestoneRecords,
    setMilestoneStatus,
    cannot,
    colors,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Pick default age tier closest to active child's age
  const initialTier = useMemo(() => {
    const ageM = activeAge.totalMonths;
    const match = AGE_TIERS.find((t) => t.months >= ageM);
    return match ? match.months : 12;
  }, [activeAge.totalMonths]);

  const [selectedAgeMonths, setSelectedAgeMonths] =
    useState<number>(initialTier);
  const [selectedCategory, setSelectedCategory] = useState<
    MilestoneCategory | 'all'
  >('all');

  // Notes Modal state
  const [editingMilestone, setEditingMilestone] =
    useState<MilestoneDefinition | null>(null);
  const [noteInput, setNoteInput] = useState('');

  // Filter milestones by age tier and category
  const filteredMilestones = useMemo(() => {
    return MILESTONES_CATALOG.filter((m) => {
      const matchAge = m.ageMonthTier === selectedAgeMonths;
      const matchCat =
        selectedCategory === 'all' || m.category === selectedCategory;
      return matchAge && matchCat;
    });
  }, [selectedAgeMonths, selectedCategory]);

  // Calculate statistics for the current selected tier
  const tierMilestones = useMemo(() => {
    return MILESTONES_CATALOG.filter(
      (m) => m.ageMonthTier === selectedAgeMonths,
    );
  }, [selectedAgeMonths]);

  const tierStats = useMemo(() => {
    let achieved = 0;
    let inProgress = 0;
    tierMilestones.forEach((m) => {
      const rec = milestoneRecords.find((r) => r.milestoneId === m.id);
      if (rec?.status === 'achieved') achieved++;
      else if (rec?.status === 'in_progress') inProgress++;
    });
    const percent =
      tierMilestones.length > 0
        ? Math.round((achieved / tierMilestones.length) * 100)
        : 0;
    return { achieved, inProgress, total: tierMilestones.length, percent };
  }, [tierMilestones, milestoneRecords]);

  const getRecordForMilestone = (id: string) => {
    return milestoneRecords.find((r) => r.milestoneId === id);
  };

  const handleToggleStatus = (milestoneId: string) => {
    if (cannot('update', 'milestones')) {
      Alert.alert(
        'Read-Only Access',
        'You are viewing in read-only mode (Pediatrician / Viewer).',
      );
      return;
    }
    const current = getRecordForMilestone(milestoneId)?.status || 'not_yet';
    let next: MilestoneStatus = 'achieved';
    if (current === 'achieved') next = 'not_yet';
    else if (current === 'not_yet') next = 'in_progress';
    else if (current === 'in_progress') next = 'achieved';

    setMilestoneStatus(milestoneId, next);
  };

  const handleOpenNotes = (milestone: MilestoneDefinition) => {
    const existing = getRecordForMilestone(milestone.id);
    setEditingMilestone(milestone);
    setNoteInput(existing?.notes || '');
  };

  const handleSaveNotes = () => {
    if (!editingMilestone) return;
    if (cannot('update', 'milestones')) {
      Alert.alert(
        'Read-Only Access',
        'You are viewing in read-only mode (Pediatrician / Viewer).',
      );
      return;
    }
    const existing = getRecordForMilestone(editingMilestone.id);
    setMilestoneStatus(
      editingMilestone.id,
      existing?.status || 'in_progress',
      noteInput.trim(),
    );
    setEditingMilestone(null);
  };

  const getCategoryBadge = (category: MilestoneCategory) => {
    switch (category) {
      case 'motor':
        return <Badge label="🏃 Motor" variant="teal" size="sm" />;
      case 'cognitive':
        return <Badge label="🧠 Cognitive" variant="purple" size="sm" />;
      case 'language':
        return <Badge label="🗣️ Language" variant="primary" size="sm" />;
      case 'social':
        return <Badge label="💖 Social" variant="warning" size="sm" />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />

      {activeChild ? (
        <>
          {/* Horizontally Scrollable Age Tier Pills */}
          <View
            style={[
              styles.tierSelectorWrapper,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.outlineVariant,
              },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tierScroll}
            >
              {AGE_TIERS.map((tier) => {
                const isSelected = selectedAgeMonths === tier.months;
                return (
                  <TouchableOpacity
                    key={tier.months}
                    style={[
                      styles.tierPill,
                      { backgroundColor: colors.surfaceVariant },
                      isSelected && [
                        styles.tierPillActive,
                        { backgroundColor: colors.primary },
                      ],
                    ]}
                    onPress={() => setSelectedAgeMonths(tier.months)}
                  >
                    <Text
                      style={[
                        styles.tierPillText,
                        { color: colors.onSurfaceVariant },
                        isSelected && styles.tierPillTextActive,
                      ]}
                    >
                      {tier.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Tier Progress Dashboard Card */}
            <View
              style={[
                styles.tierProgressCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <View style={styles.progressTopRow}>
                <View>
                  <Text
                    style={[styles.progressTitle, { color: colors.onSurface }]}
                  >
                    {
                      AGE_TIERS.find((t) => t.months === selectedAgeMonths)
                        ?.label
                    }{' '}
                    Developmental Stage
                  </Text>
                  <Text
                    style={[
                      styles.progressSubtitle,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    {tierStats.achieved} of {tierStats.total} milestones
                    achieved
                  </Text>
                </View>
                <View
                  style={[
                    styles.percentBadge,
                    { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <Text style={[styles.percentText, { color: colors.primary }]}>
                    {tierStats.percent}%
                  </Text>
                </View>
              </View>

              {/* Clean Progress Track */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${tierStats.percent}%` },
                  ]}
                />
              </View>
            </View>

            {/* Domain Category Filter Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryFilters}
            >
              {(
                [
                  { id: 'all', label: 'All Categories' },
                  { id: 'motor', label: '🏃 Motor' },
                  { id: 'language', label: '🗣️ Language' },
                  { id: 'cognitive', label: '🧠 Cognitive' },
                  { id: 'social', label: '💖 Social' },
                ] as const
              ).map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.filterChip,
                      isSelected && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedCategory(cat.id)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        isSelected && styles.filterChipTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Milestone Cards List */}
            <View style={styles.milestonesList}>
              {filteredMilestones.map((item) => {
                const record = getRecordForMilestone(item.id);
                const status: MilestoneStatus = record?.status || 'not_yet';
                const isAchieved = status === 'achieved';
                const isInProgress = status === 'in_progress';

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.milestoneCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <View style={styles.cardHeaderLeft}>
                        {getCategoryBadge(item.category)}
                        {record?.achievedDate && (
                          <Text
                            style={[
                              styles.achievedDateText,
                              { color: colors.onSurfaceVariant },
                            ]}
                          >
                            • Met at {formatDateTime(record.achievedDate)}
                          </Text>
                        )}
                      </View>

                      {/* Status Toggle Button */}
                      <TouchableOpacity
                        style={[
                          styles.statusToggleBtn,
                          isAchieved
                            ? styles.statusAchieved
                            : isInProgress
                              ? styles.statusInProgress
                              : [
                                  styles.statusNotYet,
                                  {
                                    backgroundColor: colors.surfaceVariant,
                                    borderColor: colors.outlineVariant,
                                  },
                                ],
                        ]}
                        onPress={() => handleToggleStatus(item.id)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={
                            isAchieved
                              ? 'checkmark-circle'
                              : isInProgress
                                ? 'time'
                                : 'ellipse-outline'
                          }
                          size={18}
                          color={
                            isAchieved
                              ? colors.onPrimary
                              : isInProgress
                                ? colors.onPrimary
                                : colors.onSurfaceVariant
                          }
                        />
                        <Text
                          style={[
                            styles.statusToggleText,
                            (isAchieved || isInProgress) && {
                              color: colors.onPrimary,
                            },
                            !isAchieved &&
                              !isInProgress && {
                                color: colors.onSurfaceVariant,
                              },
                          ]}
                        >
                          {isAchieved
                            ? 'Achieved'
                            : isInProgress
                              ? 'In Progress'
                              : 'Not Yet'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Title & Description */}
                    <Text
                      style={[
                        styles.milestoneTitle,
                        { color: colors.onSurface },
                        isAchieved && styles.milestoneTitleDone,
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.milestoneDesc,
                        { color: colors.onSurfaceVariant },
                      ]}
                    >
                      {item.description}
                    </Text>

                    {/* Red Flag Warning */}
                    {item.redFlagWarning && (
                      <View style={styles.redFlagBox}>
                        <Ionicons
                          name="medical"
                          size={14}
                          color={colors.error}
                        />
                        <Text style={styles.redFlagText}>
                          {item.redFlagWarning}
                        </Text>
                      </View>
                    )}

                    {/* Notes & Observation Snippet */}
                    {record?.notes ? (
                      <TouchableOpacity
                        style={styles.notesBox}
                        onPress={() => handleOpenNotes(item)}
                      >
                        <Ionicons
                          name="document-text-outline"
                          size={14}
                          color={colors.primary}
                        />
                        <Text style={styles.notesSnippetText} numberOfLines={2}>
                          {`"${record.notes}"`}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.addNoteBtn}
                        onPress={() => handleOpenNotes(item)}
                      >
                        <Ionicons
                          name="pencil-outline"
                          size={14}
                          color={colors.onSurfaceVariant}
                        />
                        <Text style={styles.addNoteBtnText}>
                          Add observations or milestone notes
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>

          {/* Notes Modal */}
          <Modal visible={!!editingMilestone} animationType="fade" transparent>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Milestone Observations</Text>
                  <TouchableOpacity onPress={() => setEditingMilestone(null)}>
                    <Ionicons
                      name="close"
                      size={24}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                </View>
                <Text style={styles.modalMilestoneTitle}>
                  {editingMilestone?.title}
                </Text>
                <TextInput
                  style={styles.modalTextInput}
                  placeholder="e.g. Kim held head steady for 3 minutes without assistance during tummy time"
                  placeholderTextColor={colors.onSurfaceVariant}
                  multiline
                  numberOfLines={4}
                  value={noteInput}
                  onChangeText={setNoteInput}
                />
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setEditingMilestone(null)}
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalSaveBtn}
                    onPress={handleSaveNotes}
                  >
                    <Text style={styles.modalSaveText}>Save Notes</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </>
      ) : (
        <EmptyState
          icon="walk-outline"
          title="No child selected"
          message="Add a child or select a profile from the header to view milestones."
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
    tierSelectorWrapper: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
      paddingVertical: 10,
    },
    tierScroll: {
      paddingHorizontal: 16,
      gap: 8,
    },
    tierPill: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 9999,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    tierPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    tierPillText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    tierPillTextActive: {
      color: colors.onPrimary,
      fontWeight: '700',
    },
    body: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 14,
    },
    tierProgressCard: {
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
      marginBottom: 14,
    },
    progressTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    progressTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    progressSubtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    percentBadge: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 9999,
    },
    percentText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.primary,
    },
    progressTrack: {
      height: 8,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 4,
      overflow: 'hidden',
    },
    progressBar: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 4,
    },
    categoryFilters: {
      gap: 8,
      marginBottom: 14,
    },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    filterChipActive: {
      backgroundColor: colors.primaryContainer,
      borderColor: colors.primary,
    },
    filterChipText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    filterChipTextActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    milestonesList: {
      gap: 12,
    },
    milestoneCard: {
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
    cardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    cardHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    achievedDateText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '500',
    },
    statusToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 9999,
    },
    statusAchieved: {
      backgroundColor: colors.success,
    },
    statusInProgress: {
      backgroundColor: colors.warning,
    },
    statusNotYet: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    statusToggleText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
    },
    milestoneTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
      lineHeight: 20,
      marginBottom: 4,
    },
    milestoneTitleDone: {
      color: colors.onSurface,
    },
    milestoneDesc: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      lineHeight: 19,
      marginBottom: 8,
    },
    redFlagBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.errorContainer,
      padding: 8,
      borderRadius: 10,
      gap: 6,
      marginBottom: 8,
    },
    redFlagText: {
      fontSize: 11,
      color: colors.error,
      fontWeight: '600',
      flex: 1,
    },
    notesBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      padding: 8,
      borderRadius: 10,
      gap: 6,
    },
    notesSnippetText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontStyle: 'italic',
      flex: 1,
    },
    addNoteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingTop: 4,
    },
    addNoteBtnText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '600',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      justifyContent: 'center',
      padding: 20,
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 20,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.onSurface,
    },
    modalMilestoneTitle: {
      fontSize: 13,
      color: colors.primary,
      fontWeight: '600',
      marginBottom: 12,
    },
    modalTextInput: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 10,
      padding: 12,
      fontSize: 15,
      color: colors.onSurface,
      height: 100,
      textAlignVertical: 'top',
      marginBottom: 16,
    },
    modalFooter: {
      flexDirection: 'row',
      gap: 12,
    },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 12,
      alignItems: 'center',
      borderRadius: 10,
      backgroundColor: colors.surfaceVariant,
    },
    modalCancelText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    modalSaveBtn: {
      flex: 2,
      paddingVertical: 12,
      alignItems: 'center',
      borderRadius: 10,
      backgroundColor: colors.primary,
    },
    modalSaveText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });
