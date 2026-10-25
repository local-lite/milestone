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
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { Badge } from '../../components/Badge';
import { AGE_TIERS, MILESTONES_CATALOG } from '../../constants/milestonesData';
import { MilestoneCategory, MilestoneDefinition, MilestoneStatus } from '../../types';

export default function MilestonesScreen() {
  const { activeChild, activeAge, milestoneRecords, setMilestoneStatus, cannot, colors, isDark } = useApp();

  // Pick default age tier closest to active child's age
  const initialTier = useMemo(() => {
    const ageM = activeAge.totalMonths;
    const match = AGE_TIERS.find((t) => t.months >= ageM);
    return match ? match.months : 12;
  }, [activeAge.totalMonths]);

  const [selectedAgeMonths, setSelectedAgeMonths] = useState<number>(initialTier);
  const [selectedCategory, setSelectedCategory] = useState<MilestoneCategory | 'all'>('all');

  // Notes Modal state
  const [editingMilestone, setEditingMilestone] = useState<MilestoneDefinition | null>(null);
  const [noteInput, setNoteInput] = useState('');

  // Filter milestones by age tier and category
  const filteredMilestones = useMemo(() => {
    return MILESTONES_CATALOG.filter((m) => {
      const matchAge = m.ageMonthTier === selectedAgeMonths;
      const matchCat = selectedCategory === 'all' || m.category === selectedCategory;
      return matchAge && matchCat;
    });
  }, [selectedAgeMonths, selectedCategory]);

  // Calculate statistics for the current selected tier
  const tierMilestones = useMemo(() => {
    return MILESTONES_CATALOG.filter((m) => m.ageMonthTier === selectedAgeMonths);
  }, [selectedAgeMonths]);

  const tierStats = useMemo(() => {
    let achieved = 0;
    let inProgress = 0;
    tierMilestones.forEach((m) => {
      const rec = milestoneRecords.find((r) => r.milestoneId === m.id);
      if (rec?.status === 'achieved') achieved++;
      else if (rec?.status === 'in_progress') inProgress++;
    });
    const percent = tierMilestones.length > 0 ? Math.round((achieved / tierMilestones.length) * 100) : 0;
    return { achieved, inProgress, total: tierMilestones.length, percent };
  }, [tierMilestones, milestoneRecords]);

  const getRecordForMilestone = (id: string) => {
    return milestoneRecords.find((r) => r.milestoneId === id);
  };

  const handleToggleStatus = (milestoneId: string) => {
    if (cannot('update', 'milestones')) {
      Alert.alert('Read-Only Access', 'You are viewing in read-only mode (Pediatrician / Viewer).');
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
      Alert.alert('Read-Only Access', 'You are viewing in read-only mode (Pediatrician / Viewer).');
      return;
    }
    const existing = getRecordForMilestone(editingMilestone.id);
    setMilestoneStatus(
      editingMilestone.id,
      existing?.status || 'in_progress',
      noteInput.trim()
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

      {!activeChild && (
        <View style={styles.noChildNotice}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.noChildNoticeText}>
            Add a child profile in the header or dashboard to record milestones.
          </Text>
        </View>
      )}

      {/* Horizontally Scrollable Age Tier Pills */}
      <View style={[styles.tierSelectorWrapper, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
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
                  { backgroundColor: colors.surfaceSubtle },
                  isSelected && [styles.tierPillActive, { backgroundColor: colors.primary }],
                ]}
                onPress={() => setSelectedAgeMonths(tier.months)}
              >
                <Text
                  style={[
                    styles.tierPillText,
                    { color: colors.textSecondary },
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
        <View style={[styles.tierProgressCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <View style={styles.progressTopRow}>
            <View>
              <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>
                {AGE_TIERS.find((t) => t.months === selectedAgeMonths)?.label} Developmental Stage
              </Text>
              <Text style={[styles.progressSubtitle, { color: colors.textMuted }]}>
                {tierStats.achieved} of {tierStats.total} milestones achieved
              </Text>
            </View>
            <View style={[styles.percentBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.percentText, { color: colors.primaryDark }]}>{tierStats.percent}%</Text>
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
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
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
              <View key={item.id} style={[styles.milestoneCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                <View style={styles.cardTop}>
                  <View style={styles.cardHeaderLeft}>
                    {getCategoryBadge(item.category)}
                    {record?.achievedDate && (
                      <Text style={[styles.achievedDateText, { color: colors.textMuted }]}>• Met at {record.achievedDate}</Text>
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
                        : [styles.statusNotYet, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }],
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
                          ? '#FFFFFF'
                          : isInProgress
                          ? '#FFFFFF'
                          : colors.textMuted
                      }
                    />
                    <Text
                      style={[
                        styles.statusToggleText,
                        (isAchieved || isInProgress) && { color: '#FFFFFF' },
                        !isAchieved && !isInProgress && { color: colors.textSecondary },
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
                <Text style={[styles.milestoneTitle, { color: colors.textPrimary }, isAchieved && styles.milestoneTitleDone]}>
                  {item.title}
                </Text>
                <Text style={[styles.milestoneDesc, { color: colors.textSecondary }]}>{item.description}</Text>

                {/* Red Flag Warning */}
                {item.redFlagWarning && (
                  <View style={styles.redFlagBox}>
                    <Ionicons name="medical" size={14} color={THEME.colors.danger} />
                    <Text style={styles.redFlagText}>{item.redFlagWarning}</Text>
                  </View>
                )}

                {/* Notes & Observation Snippet */}
                {record?.notes ? (
                  <TouchableOpacity
                    style={styles.notesBox}
                    onPress={() => handleOpenNotes(item)}
                  >
                    <Ionicons name="document-text-outline" size={14} color={THEME.colors.primary} />
                    <Text style={styles.notesSnippetText} numberOfLines={2}>
                      {`"${record.notes}"`}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.addNoteBtn}
                    onPress={() => handleOpenNotes(item)}
                  >
                    <Ionicons name="pencil-outline" size={14} color={THEME.colors.textMuted} />
                    <Text style={styles.addNoteBtnText}>Add observations or milestone notes</Text>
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
                <Ionicons name="close" size={24} color={THEME.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMilestoneTitle}>{editingMilestone?.title}</Text>
            <TextInput
              style={styles.modalTextInput}
              placeholder="e.g. Liam held head steady for 3 minutes without assistance during tummy time"
              placeholderTextColor={THEME.colors.textMuted}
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
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveNotes}>
                <Text style={styles.modalSaveText}>Save Notes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  tierSelectorWrapper: {
    backgroundColor: THEME.colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingVertical: 10,
  },
  tierScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tierPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  tierPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  tierPillText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  tierPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  tierProgressCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
    marginBottom: 14,
  },
  progressTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  progressSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  percentBadge: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  percentText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  progressTrack: {
    height: 8,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 4,
  },
  categoryFilters: {
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.cardBackground,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  filterChipActive: {
    backgroundColor: THEME.colors.primaryLight,
    borderColor: THEME.colors.primary,
  },
  filterChipText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  filterChipTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
  milestonesList: {
    gap: 12,
  },
  milestoneCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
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
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
  statusToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
  },
  statusAchieved: {
    backgroundColor: THEME.colors.success,
  },
  statusInProgress: {
    backgroundColor: THEME.colors.warning,
  },
  statusNotYet: {
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  statusToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  milestoneTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    lineHeight: 20,
    marginBottom: 4,
  },
  milestoneTitleDone: {
    color: THEME.colors.textPrimary,
  },
  milestoneDesc: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    lineHeight: 19,
    marginBottom: 8,
  },
  redFlagBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.dangerLight,
    padding: 8,
    borderRadius: THEME.radii.md,
    gap: 6,
    marginBottom: 8,
  },
  redFlagText: {
    fontSize: 11,
    color: THEME.colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surfaceSubtle,
    padding: 8,
    borderRadius: THEME.radii.md,
    gap: 6,
  },
  notesSnippetText: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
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
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    padding: 20,
    ...THEME.shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  modalMilestoneTitle: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.primaryDark,
    fontWeight: '600',
    marginBottom: 12,
  },
  modalTextInput: {
    backgroundColor: THEME.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.md,
    padding: 12,
    fontSize: THEME.typography.sizes.base,
    color: THEME.colors.textPrimary,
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
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  modalCancelText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  modalSaveBtn: {
    flex: 2,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primary,
  },
  modalSaveText: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: '#FFFFFF',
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
