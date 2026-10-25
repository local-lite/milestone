import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { Badge } from '../../components/Badge';
import { PRIMARY_TEETH } from '../../constants/teethData';
import { LogGrowthModal } from '../../components/LogGrowthModal';
import { LogMedicationModal } from '../../components/LogMedicationModal';
import { LogDoseModal } from '../../components/LogDoseModal';
import { Medication, ToothPosition } from '../../types';

export default function HealthScreen() {
  const {
    activeChild,
    medications,
    growthRecords,
    teethRecords,
    toggleToothErupted,
    deleteGrowthRecord,
    deleteMedication,
    can,
    cannot,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'meds' | 'growth' | 'teeth'>('meds');

  // Modals
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [selectedDoseMed, setSelectedDoseMed] = useState<Medication | null>(null);

  // Teeth calculation
  const totalTeeth = PRIMARY_TEETH.length; // 20
  const eruptedTeethCount = teethRecords.filter((t) => t.isErupted).length;

  const handleToothPress = (toothId: ToothPosition, name: string) => {
    if (cannot('update', 'teeth')) {
      Alert.alert('Read-Only Access', 'You are viewing in read-only mode (Pediatrician / Viewer).');
      return;
    }
    const existing = teethRecords.find((t) => t.toothId === toothId);
    const willBeErupted = !existing?.isErupted;

    Alert.alert(
      name,
      willBeErupted
        ? 'Mark this tooth as erupted today?'
        : 'Mark this tooth as not yet erupted?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: willBeErupted ? 'Mark Erupted' : 'Remove Eruption',
          onPress: () => toggleToothErupted(toothId),
        },
      ]
    );
  };

  const handleDeleteGrowth = (id: string, date: string) => {
    Alert.alert('Delete Measurement', `Delete growth record for ${date}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteGrowthRecord(id) },
    ]);
  };

  const handleDeleteMed = (id: string, name: string) => {
    Alert.alert('Remove Medication', `Remove ${name} from records?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteMedication(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <HeaderBar />

      {!activeChild && (
        <View style={styles.noChildNotice}>
          <Ionicons name="information-circle-outline" size={18} color={THEME.colors.primary} />
          <Text style={styles.noChildNoticeText}>
            Add a child profile in the header or dashboard to log medications, vitals, and teeth.
          </Text>
        </View>
      )}

      {/* Segmented Sub-Tab Switcher */}
      <View style={styles.subTabWrapper}>
        <View style={styles.subTabs}>
          {[
            { id: 'meds', label: 'Medications', icon: 'medkit-outline' },
            { id: 'growth', label: 'Growth', icon: 'scale-outline' },
            { id: 'teeth', label: 'Teeth', icon: 'happy-outline' },
          ].map((t) => {
            const isSelected = activeSubTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.subTabBtn, isSelected && styles.subTabBtnActive]}
                onPress={() => setActiveSubTab(t.id as any)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={t.icon as any}
                  size={15}
                  color={isSelected ? THEME.colors.primaryDark : THEME.colors.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={[styles.subTabText, isSelected && styles.subTabTextActive]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* ================= MEDICATIONS SUB-TAB ================= */}
        {activeSubTab === 'meds' && (
          <View>
            {/* Allergies Banner */}
            {activeChild?.allergies && activeChild.allergies.length > 0 && (
              <View style={styles.allergyBanner}>
                <Ionicons name="warning" size={20} color={THEME.colors.danger} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.allergyBannerTitle}>Known Drug & Food Allergies</Text>
                  <Text style={styles.allergyBannerDesc}>
                    {activeChild.allergies.join(' • ')}
                  </Text>
                </View>
              </View>
            )}

            {/* Header with Add Button */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Prescriptions & Supplements</Text>
                <Text style={styles.sectionSubtitle}>
                  {medications.filter((m) => m.isActive).length} active medication(s)
                </Text>
              </View>
              {can('create', 'medications') ? (
                <TouchableOpacity
                  style={styles.addPrimaryBtn}
                  onPress={() => setMedModalOpen(true)}
                >
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                  <Text style={styles.addPrimaryBtnText}>Add Med</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.readOnlyTag}>
                  <Ionicons name="eye-outline" size={13} color="#7E22CE" />
                  <Text style={styles.readOnlyTagText}>Read-Only</Text>
                </View>
              )}
            </View>

            {medications.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="medical-outline" size={36} color={THEME.colors.textMuted} />
                <Text style={styles.emptyCardTitle}>No Medications Logged</Text>
                <Text style={styles.emptyCardSubtitle}>
                  Track ongoing vitamins, antibiotics, allergy drops, or pain relief.
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {medications.map((med) => {
                  const lastDoseStr = med.lastDoseTime
                    ? new Date(med.lastDoseTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        month: 'short',
                        day: 'numeric',
                      })
                    : null;

                  return (
                    <View
                      key={med.id}
                      style={[styles.medCard, !med.isActive && styles.medCardInactive]}
                    >
                      <View style={styles.medCardTop}>
                        <View style={styles.medTitleBlock}>
                          <Text style={styles.medCardName}>{med.name}</Text>
                          <Text style={styles.medCardDosage}>
                            {med.dosage} • {med.frequency}
                          </Text>
                        </View>
                        <Badge
                          label={med.isActive ? 'Active' : 'Completed'}
                          variant={med.isActive ? 'teal' : 'neutral'}
                          size="sm"
                        />
                      </View>

                      {/* Indication / Route info */}
                      <View style={styles.medMetaRow}>
                        <View style={styles.medMetaPill}>
                          <Text style={styles.medMetaPillText}>{med.route}</Text>
                        </View>
                        <Text style={styles.medReasonText} numberOfLines={1}>
                          For: {med.reason}
                        </Text>
                      </View>

                      {med.notes ? (
                        <Text style={styles.medNotesText}>{`"${med.notes}"`}</Text>
                      ) : null}

                      {/* Last Dose Info & Actions */}
                      <View style={styles.medFooter}>
                        <View style={styles.lastDoseBlock}>
                          <Ionicons name="time-outline" size={14} color={THEME.colors.textMuted} />
                          <Text style={styles.lastDoseText}>
                            {lastDoseStr ? `Last dose: ${lastDoseStr}` : 'No dose recorded yet'}
                          </Text>
                        </View>

                        <View style={styles.medActionsRow}>
                          {can('delete', 'medications') && (
                            <TouchableOpacity
                              style={styles.deleteMedBtn}
                              onPress={() => handleDeleteMed(med.id, med.name)}
                            >
                              <Ionicons name="trash-outline" size={16} color={THEME.colors.danger} />
                            </TouchableOpacity>
                          )}

                          {med.isActive && can('update', 'medications') && (
                            <TouchableOpacity
                              style={styles.giveDoseBtn}
                              onPress={() => setSelectedDoseMed(med)}
                            >
                              <Ionicons name="checkmark-circle" size={15} color="#FFFFFF" />
                              <Text style={styles.giveDoseBtnText}>Log Dose</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ================= GROWTH VITALS SUB-TAB ================= */}
        {activeSubTab === 'growth' && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Pediatric Growth Measurements</Text>
                <Text style={styles.sectionSubtitle}>Weight, height & head circumference</Text>
              </View>
              <TouchableOpacity
                style={styles.addPrimaryBtn}
                onPress={() => setGrowthModalOpen(true)}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" />
                <Text style={styles.addPrimaryBtnText}>Log Vitals</Text>
              </TouchableOpacity>
            </View>

            {/* Latest Measurement Highlights */}
            {growthRecords.length > 0 && (
              <View style={styles.growthSummaryRow}>
                <View style={styles.growthMetricBox}>
                  <Text style={styles.growthMetricLabel}>Current Weight</Text>
                  <Text style={styles.growthMetricVal}>
                    {growthRecords[0].weightKg ? `${growthRecords[0].weightKg} kg` : '—'}
                  </Text>
                  <Text style={styles.growthMetricDate}>Measured {growthRecords[0].date}</Text>
                </View>

                <View style={styles.growthMetricBox}>
                  <Text style={styles.growthMetricLabel}>Current Height</Text>
                  <Text style={styles.growthMetricVal}>
                    {growthRecords[0].heightCm ? `${growthRecords[0].heightCm} cm` : '—'}
                  </Text>
                  <Text style={styles.growthMetricDate}>Measured {growthRecords[0].date}</Text>
                </View>

                <View style={styles.growthMetricBox}>
                  <Text style={styles.growthMetricLabel}>Head Size</Text>
                  <Text style={styles.growthMetricVal}>
                    {growthRecords[0].headCircumferenceCm ? `${growthRecords[0].headCircumferenceCm} cm` : '—'}
                  </Text>
                  <Text style={styles.growthMetricDate}>Measured {growthRecords[0].date}</Text>
                </View>
              </View>
            )}

            {/* Growth History List */}
            <View style={styles.growthHistoryCard}>
              <Text style={styles.historyCardTitle}>Measurement History</Text>
              {growthRecords.map((item, index) => {
                const isLatest = index === 0;
                return (
                  <View key={item.id} style={styles.growthHistoryItem}>
                    <View style={styles.growthItemLeft}>
                      <View style={styles.dateCol}>
                        <Text style={styles.growthDate}>{item.date}</Text>
                        {isLatest && <Badge label="Latest" variant="primary" size="sm" />}
                      </View>
                      <View style={styles.vitalsRow}>
                        {item.weightKg ? (
                          <Text style={styles.vitalTag}>⚖️ {item.weightKg} kg</Text>
                        ) : null}
                        {item.heightCm ? (
                          <Text style={styles.vitalTag}>📏 {item.heightCm} cm</Text>
                        ) : null}
                        {item.headCircumferenceCm ? (
                          <Text style={styles.vitalTag}>🧢 {item.headCircumferenceCm} cm</Text>
                        ) : null}
                      </View>
                      {item.notes ? (
                        <Text style={styles.growthNotesText}>{item.notes}</Text>
                      ) : null}
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteGrowth(item.id, item.date)}
                      style={styles.deleteGrowthBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={THEME.colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ================= TEETH CHART SUB-TAB ================= */}
        {activeSubTab === 'teeth' && (
          <View>
            {/* Teeth Summary Banner */}
            <View style={styles.teethSummaryBanner}>
              <View style={styles.teethSummaryLeft}>
                <Text style={styles.teethBannerTitle}>Primary Dentition (Baby Teeth)</Text>
                <Text style={styles.teethBannerSubtitle}>
                  {eruptedTeethCount} of {totalTeeth} teeth erupted
                </Text>
              </View>
              <View style={styles.teethCountBadge}>
                <Text style={styles.teethCountText}>{eruptedTeethCount} / 20</Text>
              </View>
            </View>

            <Text style={styles.teethInstructions}>
              Tap any tooth below to toggle eruption status or record eruption date.
            </Text>

            {/* Upper Arch (Maxilla) */}
            <View style={styles.archCard}>
              <View style={styles.archHeader}>
                <Ionicons name="arrow-up-circle-outline" size={18} color={THEME.colors.primary} />
                <Text style={styles.archTitle}>Upper Jaw (Top 10 Teeth)</Text>
              </View>

              <View style={styles.teethGrid}>
                {[0, 5].map((startIndex) => (
                  <View key={`upper-row-${startIndex}`} style={styles.teethRow}>
                    {PRIMARY_TEETH.filter((t) => t.jaw === 'upper')
                      .slice(startIndex, startIndex + 5)
                      .map((tooth) => {
                        const record = teethRecords.find((r) => r.toothId === tooth.id);
                        const isErupted = !!record?.isErupted;

                        return (
                          <TouchableOpacity
                            key={tooth.id}
                            style={[styles.toothItem, isErupted && styles.toothItemErupted]}
                            onPress={() => handleToothPress(tooth.id, tooth.name)}
                            activeOpacity={0.7}
                          >
                            <View style={[styles.toothIconWrap, isErupted && styles.toothIconWrapErupted]}>
                              <Ionicons
                                name="happy"
                                size={15}
                                color={isErupted ? '#FFFFFF' : THEME.colors.textMuted}
                              />
                            </View>
                            <Text style={[styles.toothName, isErupted && styles.toothNameErupted]} numberOfLines={2}>
                              {tooth.name
                                .replace(/^(Upper|Lower) /, '')
                                .replace('Lateral Incisor', 'Lat. Inc.')
                                .replace('Central Incisor', 'Cen. Inc.')
                                .replace(' (Left)', ' (L)')
                                .replace(' (Right)', ' (R)')}
                            </Text>
                            <Text style={styles.toothWindow} numberOfLines={1}>
                              {tooth.typicalEruptionMonthRange[0]}–{tooth.typicalEruptionMonthRange[1]}m
                            </Text>
                            {isErupted ? (
                              <View style={styles.eruptedPill}>
                                <Text style={styles.eruptedPillText}>Erupted</Text>
                              </View>
                            ) : (
                              <View style={styles.notEruptedPlaceholder} />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                ))}
              </View>
            </View>

            {/* Lower Arch (Mandible) */}
            <View style={[styles.archCard, { marginTop: 14 }]}>
              <View style={styles.archHeader}>
                <Ionicons name="arrow-down-circle-outline" size={18} color={THEME.colors.teal} />
                <Text style={styles.archTitle}>Lower Jaw (Bottom 10 Teeth)</Text>
              </View>

              <View style={styles.teethGrid}>
                {[0, 5].map((startIndex) => (
                  <View key={`lower-row-${startIndex}`} style={styles.teethRow}>
                    {PRIMARY_TEETH.filter((t) => t.jaw === 'lower')
                      .slice(startIndex, startIndex + 5)
                      .map((tooth) => {
                        const record = teethRecords.find((r) => r.toothId === tooth.id);
                        const isErupted = !!record?.isErupted;

                        return (
                          <TouchableOpacity
                            key={tooth.id}
                            style={[styles.toothItem, isErupted && styles.toothItemErupted]}
                            onPress={() => handleToothPress(tooth.id, tooth.name)}
                            activeOpacity={0.7}
                          >
                            <View style={[styles.toothIconWrap, isErupted && styles.toothIconWrapErupted]}>
                              <Ionicons
                                name="happy"
                                size={15}
                                color={isErupted ? '#FFFFFF' : THEME.colors.textMuted}
                              />
                            </View>
                            <Text style={[styles.toothName, isErupted && styles.toothNameErupted]} numberOfLines={2}>
                              {tooth.name
                                .replace(/^(Upper|Lower) /, '')
                                .replace('Lateral Incisor', 'Lat. Inc.')
                                .replace('Central Incisor', 'Cen. Inc.')
                                .replace(' (Left)', ' (L)')
                                .replace(' (Right)', ' (R)')}
                            </Text>
                            <Text style={styles.toothWindow} numberOfLines={1}>
                              {tooth.typicalEruptionMonthRange[0]}–{tooth.typicalEruptionMonthRange[1]}m
                            </Text>
                            {isErupted ? (
                              <View style={styles.eruptedPill}>
                                <Text style={styles.eruptedPillText}>Erupted</Text>
                              </View>
                            ) : (
                              <View style={styles.notEruptedPlaceholder} />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modals */}
      <LogGrowthModal visible={growthModalOpen} onClose={() => setGrowthModalOpen(false)} />
      <LogMedicationModal visible={medModalOpen} onClose={() => setMedModalOpen(false)} />
      <LogDoseModal
        visible={!!selectedDoseMed}
        medication={selectedDoseMed}
        onClose={() => setSelectedDoseMed(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  subTabWrapper: {
    backgroundColor: THEME.colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  subTabs: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 3,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: THEME.radii.sm,
    minWidth: 0,
  },
  subTabBtnActive: {
    backgroundColor: THEME.colors.cardBackground,
    ...THEME.shadows.subtle,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    flexShrink: 1,
    textAlign: 'center',
  },
  subTabTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  allergyBanner: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: THEME.radii.lg,
    padding: 12,
    gap: 10,
    marginBottom: 16,
    alignItems: 'center',
  },
  allergyBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.danger,
  },
  allergyBannerDesc: {
    fontSize: 11,
    color: '#9F1239',
    marginTop: 2,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
  },
  addPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radii.md,
  },
  addPrimaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  emptyCardTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginTop: 10,
  },
  emptyCardSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 260,
  },
  cardsList: {
    gap: 12,
  },
  medCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  medCardInactive: {
    opacity: 0.6,
  },
  medCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  medTitleBlock: {
    flex: 1,
  },
  medCardName: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  medCardDosage: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  medMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  medMetaPill: {
    backgroundColor: THEME.colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.radii.sm,
  },
  medMetaPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  medReasonText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    flex: 1,
  },
  medNotesText: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  medFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.divider,
  },
  lastDoseBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  lastDoseText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
  },
  medActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteMedBtn: {
    padding: 6,
    borderRadius: THEME.radii.sm,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  giveDoseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.teal,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.md,
  },
  giveDoseBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  growthSummaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  growthMetricBox: {
    flex: 1,
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  growthMetricLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  growthMetricVal: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginVertical: 2,
  },
  growthMetricDate: {
    fontSize: 9,
    color: THEME.colors.textSecondary,
  },
  growthHistoryCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  historyCardTitle: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 12,
  },
  growthHistoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.divider,
  },
  growthItemLeft: {
    flex: 1,
  },
  dateCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  growthDate: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  vitalsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  vitalTag: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    fontWeight: '500',
  },
  growthNotesText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 3,
    fontStyle: 'italic',
  },
  deleteGrowthBtn: {
    padding: 6,
  },
  teethSummaryBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
    marginBottom: 10,
  },
  teethSummaryLeft: {
    flex: 1,
  },
  teethBannerTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  teethBannerSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  teethCountBadge: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
  },
  teethCountText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  teethInstructions: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginBottom: 14,
  },
  archCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  archHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.divider,
  },
  archTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  teethGrid: {
    gap: 6,
  },
  teethRow: {
    flexDirection: 'row',
    gap: 4,
  },
  toothItem: {
    flex: 1,
    minWidth: 0,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 92,
  },
  toothItemErupted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  toothIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  toothIconWrapErupted: {
    backgroundColor: THEME.colors.success,
  },
  toothName: {
    fontSize: 9,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    lineHeight: 12,
    height: 24,
  },
  toothNameErupted: {
    color: '#15803D',
  },
  toothWindow: {
    fontSize: 8.5,
    color: THEME.colors.textMuted,
    marginTop: 1,
    textAlign: 'center',
  },
  eruptedPill: {
    backgroundColor: THEME.colors.successLight,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
    marginTop: 2,
  },
  eruptedPillText: {
    fontSize: 7.5,
    fontWeight: '700',
    color: THEME.colors.success,
  },
  notEruptedPlaceholder: {
    height: 12,
    marginTop: 2,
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
  readOnlyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FAF5FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: '#F3E8FF',
  },
  readOnlyTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7E22CE',
  },
});
