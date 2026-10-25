import { useState } from 'react';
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
import { computeAge } from '../../utils/age';

// Generous non-overlapping coordinates along dental arch
const UPPER_TEETH_COORDS = [
  { x: '14%', y: '79%' },   // 2nd Molar Left
  { x: '16.5%', y: '57%' }, // 1st Molar Left
  { x: '22.5%', y: '36%' }, // Canine Left
  { x: '32%', y: '20%' },   // Lateral Incisor Left
  { x: '43.5%', y: '12%' }, // Central Incisor Left
  { x: '56.5%', y: '12%' }, // Central Incisor Right
  { x: '68%', y: '20%' },   // Lateral Incisor Right
  { x: '77.5%', y: '36%' }, // Canine Right
  { x: '83.5%', y: '57%' }, // 1st Molar Right
  { x: '86%', y: '79%' },   // 2nd Molar Right
];

const LOWER_TEETH_COORDS = [
  { x: '14%', y: '13%' },   // 2nd Molar Left
  { x: '16.5%', y: '35%' }, // 1st Molar Left
  { x: '22.5%', y: '56%' }, // Canine Left
  { x: '32%', y: '72%' },   // Lateral Incisor Left
  { x: '43.5%', y: '80%' }, // Central Incisor Left
  { x: '56.5%', y: '80%' }, // Central Incisor Right
  { x: '68%', y: '72%' },   // Lateral Incisor Right
  { x: '77.5%', y: '56%' }, // Canine Right
  { x: '83.5%', y: '35%' }, // 1st Molar Right
  { x: '86%', y: '13%' },   // 2nd Molar Right
];

function getToothType(id: string): 'incisor' | 'canine' | 'molar' {
  if (id.includes('molar')) return 'molar';
  if (id.includes('canine')) return 'canine';
  return 'incisor';
}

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
    colors,
    isDark,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'meds' | 'growth' | 'teeth'>('meds');
  const [activeJawTab, setActiveJawTab] = useState<'both' | 'upper' | 'lower'>('both');
  const [selectedToothId, setSelectedToothId] = useState<ToothPosition | null>(null);

  // Modals
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [selectedDoseMed, setSelectedDoseMed] = useState<Medication | null>(null);

  // Teeth calculation
  const totalTeeth = PRIMARY_TEETH.length; // 20
  const eruptedTeethCount = teethRecords.filter((t) => t.isErupted).length;
  const upperEruptedCount = teethRecords.filter((t) => t.isErupted && t.toothId.startsWith('upper_')).length;
  const lowerEruptedCount = teethRecords.filter((t) => t.isErupted && t.toothId.startsWith('lower_')).length;

  const incisorsErupted = teethRecords.filter((t) => t.isErupted && (t.toothId.includes('central') || t.toothId.includes('lateral'))).length;
  const caninesErupted = teethRecords.filter((t) => t.isErupted && t.toothId.includes('canine')).length;
  const molarsErupted = teethRecords.filter((t) => t.isErupted && t.toothId.includes('molar')).length;

  const childAgeInfo = activeChild?.birthDate ? computeAge(activeChild.birthDate) : null;
  const nextTooth = PRIMARY_TEETH.find((t) => !teethRecords.some((r) => r.toothId === t.id && r.isErupted));

  const handleToothSelect = (toothId: ToothPosition, name: string) => {
    if (selectedToothId === toothId) {
      handleToothPress(toothId, name);
    } else {
      setSelectedToothId(toothId);
    }
  };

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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />

      {!activeChild && (
        <View style={styles.noChildNotice}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.noChildNoticeText}>
            Add a child profile in the header or dashboard to log medications, vitals, and teeth.
          </Text>
        </View>
      )}

      {/* Segmented Sub-Tab Switcher */}
      <View style={[styles.subTabWrapper, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <View style={[styles.subTabs, { backgroundColor: colors.surfaceSubtle }]}>
          {[
            { id: 'meds', label: 'Medications', icon: 'medkit-outline' },
            { id: 'growth', label: 'Growth', icon: 'scale-outline' },
            { id: 'teeth', label: 'Teeth', icon: 'happy-outline' },
          ].map((t) => {
            const isSelected = activeSubTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.subTabBtn,
                  isSelected && [styles.subTabBtnActive, { backgroundColor: colors.cardBackground }],
                ]}
                onPress={() => setActiveSubTab(t.id as any)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={t.icon as any}
                  size={15}
                  color={isSelected ? colors.primary : colors.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={[
                    styles.subTabText,
                    { color: colors.textSecondary },
                    isSelected && [styles.subTabTextActive, { color: colors.primary }],
                  ]}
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
          !activeChild ? (
            <View style={styles.emptyCard}>
              <Ionicons name="medical-outline" size={44} color={THEME.colors.textMuted} />
              <Text style={styles.emptyCardTitle}>No Child Selected</Text>
              <Text style={styles.emptyCardSubtitle}>
                Select or add a child profile in the header to manage prescriptions, vitamins, and supplements.
              </Text>
            </View>
          ) : (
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
          ))}

        {/* ================= GROWTH VITALS SUB-TAB ================= */}
        {activeSubTab === 'growth' && (
          !activeChild ? (
            <View style={styles.emptyCard}>
              <Ionicons name="scale-outline" size={44} color={THEME.colors.textMuted} />
              <Text style={styles.emptyCardTitle}>No Child Selected</Text>
              <Text style={styles.emptyCardSubtitle}>
                Select or add a child profile in the header to record and track pediatric growth measurements.
              </Text>
            </View>
          ) : (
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

              {/* Growth History List or Empty State */}
              {growthRecords.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="scale-outline" size={36} color={THEME.colors.textMuted} />
                  <Text style={styles.emptyCardTitle}>No Growth Records</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    Log your child&apos;s weight, height, and head circumference to monitor their physical development over time.
                  </Text>
                </View>
              ) : (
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
              )}
            </View>
          )
        )}

        {/* ================= TEETH CHART SUB-TAB ================= */}
        {activeSubTab === 'teeth' && (
          !activeChild ? (
            <View style={styles.emptyCard}>
              <Ionicons name="happy-outline" size={44} color={THEME.colors.textMuted} />
              <Text style={styles.emptyCardTitle}>No Child Selected</Text>
              <Text style={styles.emptyCardSubtitle}>
                Select or add a child profile in the header to track baby teeth eruption and view their anatomical dental chart.
              </Text>
            </View>
          ) : (
            <View>
              {/* Teething Progress & Milestone Summary */}
              <View style={styles.teethSummaryBanner}>
                <View style={styles.teethSummaryTopRow}>
                  <View style={styles.teethSummaryLeft}>
                    <Text style={styles.teethBannerTitle}>Primary Dentition (Baby Teeth)</Text>
                    <Text style={styles.teethBannerSubtitle}>
                      {eruptedTeethCount} of {totalTeeth} teeth erupted ({Math.round((eruptedTeethCount / totalTeeth) * 100)}%){childAgeInfo ? ` • ${childAgeInfo.formatted}` : ''}
                    </Text>
                  </View>
                  <View style={styles.teethCountBadge}>
                    <Text style={styles.teethCountText}>{eruptedTeethCount} / 20</Text>
                  </View>
                </View>

                {/* Progress Bar */}
                <View style={styles.teethProgressBarBg}>
                  <View
                    style={[
                      styles.teethProgressBarFill,
                      { width: `${Math.max(6, (eruptedTeethCount / totalTeeth) * 100)}%` },
                    ]}
                  />
                </View>

                {/* Category Breakdown Chips */}
                <View style={styles.teethBreakdownRow}>
                  <View style={styles.teethBreakdownChip}>
                    <Text style={styles.teethBreakdownChipLabel}>Incisors</Text>
                    <Text style={styles.teethBreakdownChipVal}>{incisorsErupted} / 8</Text>
                  </View>
                  <View style={styles.teethBreakdownChip}>
                    <Text style={styles.teethBreakdownChipLabel}>Canines</Text>
                    <Text style={styles.teethBreakdownChipVal}>{caninesErupted} / 4</Text>
                  </View>
                  <View style={styles.teethBreakdownChip}>
                    <Text style={styles.teethBreakdownChipLabel}>Molars</Text>
                    <Text style={styles.teethBreakdownChipVal}>{molarsErupted} / 8</Text>
                  </View>
                </View>

                {/* Next Expected Teething Insight */}
                {nextTooth && (
                  <View style={styles.nextTeethBanner}>
                    <Ionicons name="sparkles" size={14} color="#D97706" />
                    <Text style={styles.nextTeethText}>
                      Next to watch: <Text style={{ fontWeight: '700' }}>{nextTooth.name.replace(/^(Upper|Lower) /, '')}</Text> ({nextTooth.typicalEruptionMonthRange[0]}–{nextTooth.typicalEruptionMonthRange[1]} mo)
                    </Text>
                  </View>
                )}
              </View>

              {/* Arch Selector Tabs: Both / Upper / Lower */}
              <View style={styles.archTabsRow}>
                {[
                  { id: 'both', label: 'Both Jaws (20)' },
                  { id: 'upper', label: 'Upper Jaw (10)' },
                  { id: 'lower', label: 'Lower Jaw (10)' },
                ].map((tab) => {
                  const isSelected = activeJawTab === tab.id;
                  return (
                    <TouchableOpacity
                      key={tab.id}
                      style={[styles.archTabBtn, isSelected && styles.archTabBtnActive]}
                      onPress={() => setActiveJawTab(tab.id as any)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.archTabText, isSelected && styles.archTabTextActive]}>
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Interactive Selected Tooth Card */}
              {(() => {
                const selectedTooth = selectedToothId
                  ? PRIMARY_TEETH.find((t) => t.id === selectedToothId)
                  : null;

                if (selectedTooth) {
                  const record = teethRecords.find((r) => r.toothId === selectedTooth.id);
                  const isErupted = !!record?.isErupted;
                  const toothType = getToothType(selectedTooth.id);

                  return (
                    <View style={styles.selectedToothCard}>
                      <View style={styles.selectedToothLeft}>
                        <View style={[styles.selectedToothIconWrap, isErupted && styles.toothIconWrapErupted]}>
                          <Ionicons
                            name="happy"
                            size={20}
                            color={isErupted ? '#FFFFFF' : THEME.colors.textMuted}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.selectedToothTitle}>{selectedTooth.name}</Text>
                            <View style={styles.toothTypeBadge}>
                              <Text style={styles.toothTypeBadgeText}>{toothType.toUpperCase()}</Text>
                            </View>
                          </View>
                          <Text style={styles.selectedToothSub}>
                            Typical window: {selectedTooth.typicalEruptionMonthRange[0]}–{selectedTooth.typicalEruptionMonthRange[1]} mo
                            {isErupted && record?.eruptedDate ? ` • Erupted: ${record.eruptedDate}` : ''}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.toggleEruptBtn, isErupted ? styles.toggleEruptBtnRemove : styles.toggleEruptBtnAdd]}
                        onPress={() => handleToothPress(selectedTooth.id, selectedTooth.name)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isErupted ? 'close-circle-outline' : 'checkmark-circle-outline'}
                          size={16}
                          color={isErupted ? THEME.colors.danger : '#FFFFFF'}
                        />
                        <Text style={[styles.toggleEruptBtnText, isErupted && styles.toggleEruptBtnTextRemove]}>
                          {isErupted ? 'Remove' : 'Mark Erupted'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                }

                return (
                  <View style={styles.toothTapPromptCard}>
                    <Ionicons name="finger-print-outline" size={16} color={THEME.colors.primary} />
                    <Text style={styles.toothTapPromptText}>
                      Tap any tooth along the jaw arch to view details or toggle eruption.
                    </Text>
                  </View>
                );
              })()}

              {/* Upper Arch (Maxilla) */}
              {(activeJawTab === 'both' || activeJawTab === 'upper') && (
                <View style={styles.archCard}>
                  <View style={styles.archHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="arrow-up-circle-outline" size={18} color={THEME.colors.primary} />
                      <Text style={styles.archTitle}>Upper Jaw (Maxilla)</Text>
                    </View>
                    <View style={styles.archBadge}>
                      <Text style={styles.archBadgeText}>{upperEruptedCount} / 10 Erupted</Text>
                    </View>
                  </View>

                  <View style={styles.jawArena}>
                    {/* Horseshoe Gum Arch */}
                    <View style={styles.gumArchUpper} />

                    {/* Dental Midline */}
                    <View style={styles.dentalMidlineUpper} />

                    {/* Patient Quadrant Orientation (R on Left, L on Right) */}
                    <View style={[styles.quadrantMarker, { left: 8, top: '48%' }]}>
                      <Text style={styles.quadrantText}>R</Text>
                    </View>
                    <View style={[styles.quadrantMarker, { right: 8, top: '48%' }]}>
                      <Text style={styles.quadrantText}>L</Text>
                    </View>

                    {/* Center Palate Label */}
                    <View style={styles.jawCenterLabelWrapUpper}>
                      <Text style={styles.jawCenterLabel}>Upper Arch</Text>
                      <Text style={styles.jawCenterSubLabel}>MAXILLA</Text>
                    </View>

                    {/* 10 Upper Teeth with Spaced Coordinates */}
                    {PRIMARY_TEETH.filter((t) => t.jaw === 'upper').map((tooth, idx) => {
                      const coord = UPPER_TEETH_COORDS[idx];
                      const record = teethRecords.find((r) => r.toothId === tooth.id);
                      const isErupted = !!record?.isErupted;
                      const isSelected = selectedToothId === tooth.id;
                      const toothType = getToothType(tooth.id);

                      return (
                        <TouchableOpacity
                          key={tooth.id}
                          style={[
                            styles.jawToothBtn,
                            toothType === 'molar' && styles.jawToothBtnMolar,
                            toothType === 'canine' && styles.jawToothBtnCanine,
                            toothType === 'incisor' && styles.jawToothBtnIncisor,
                            { left: coord.x as any, top: coord.y as any },
                            isErupted && styles.jawToothBtnErupted,
                            isSelected && styles.jawToothBtnSelected,
                          ]}
                          onPress={() => handleToothSelect(tooth.id, tooth.name)}
                          activeOpacity={0.7}
                        >
                          {isErupted ? (
                            <View style={styles.eruptedToothContent}>
                              <Ionicons name="happy" size={16} color={THEME.colors.success} />
                              <View style={styles.eruptedToothDot} />
                            </View>
                          ) : (
                            <View style={styles.uneruptedToothContent}>
                              <Text style={styles.jawToothMonthText}>
                                {tooth.typicalEruptionMonthRange[0]}m
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Lower Arch (Mandible) */}
              {(activeJawTab === 'both' || activeJawTab === 'lower') && (
                <View style={[styles.archCard, activeJawTab === 'both' && { marginTop: 14 }]}>
                  <View style={styles.archHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="arrow-down-circle-outline" size={18} color={THEME.colors.teal} />
                      <Text style={styles.archTitle}>Lower Jaw (Mandible)</Text>
                    </View>
                    <View style={[styles.archBadge, { backgroundColor: '#CCFBF1' }]}>
                      <Text style={[styles.archBadgeText, { color: '#0F766E' }]}>
                        {lowerEruptedCount} / 10 Erupted
                      </Text>
                    </View>
                  </View>

                  <View style={styles.jawArena}>
                    {/* Horseshoe Gum Arch */}
                    <View style={styles.gumArchLower} />

                    {/* Dental Midline */}
                    <View style={styles.dentalMidlineLower} />

                    {/* Patient Quadrant Orientation */}
                    <View style={[styles.quadrantMarker, { left: 8, top: '48%' }]}>
                      <Text style={styles.quadrantText}>R</Text>
                    </View>
                    <View style={[styles.quadrantMarker, { right: 8, top: '48%' }]}>
                      <Text style={styles.quadrantText}>L</Text>
                    </View>

                    {/* Center Tongue Label */}
                    <View style={styles.jawCenterLabelWrapLower}>
                      <Text style={styles.jawCenterLabel}>Lower Arch</Text>
                      <Text style={styles.jawCenterSubLabel}>MANDIBLE</Text>
                    </View>

                    {/* 10 Lower Teeth with Spaced Coordinates */}
                    {PRIMARY_TEETH.filter((t) => t.jaw === 'lower').map((tooth, idx) => {
                      const coord = LOWER_TEETH_COORDS[idx];
                      const record = teethRecords.find((r) => r.toothId === tooth.id);
                      const isErupted = !!record?.isErupted;
                      const isSelected = selectedToothId === tooth.id;
                      const toothType = getToothType(tooth.id);

                      return (
                        <TouchableOpacity
                          key={tooth.id}
                          style={[
                            styles.jawToothBtn,
                            toothType === 'molar' && styles.jawToothBtnMolar,
                            toothType === 'canine' && styles.jawToothBtnCanine,
                            toothType === 'incisor' && styles.jawToothBtnIncisor,
                            { left: coord.x as any, top: coord.y as any },
                            isErupted && styles.jawToothBtnErupted,
                            isSelected && styles.jawToothBtnSelected,
                          ]}
                          onPress={() => handleToothSelect(tooth.id, tooth.name)}
                          activeOpacity={0.7}
                        >
                          {isErupted ? (
                            <View style={styles.eruptedToothContent}>
                              <Ionicons name="happy" size={16} color={THEME.colors.success} />
                              <View style={styles.eruptedToothDot} />
                            </View>
                          ) : (
                            <View style={styles.uneruptedToothContent}>
                              <Text style={styles.jawToothMonthText}>
                                {tooth.typicalEruptionMonthRange[0]}m
                              </Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Dental Orientation Legend */}
              <View style={styles.jawLegendRow}>
                <View style={styles.jawLegendItem}>
                  <View style={[styles.jawLegendDot, styles.jawLegendDotErupted]} />
                  <Text style={styles.jawLegendText}>Erupted</Text>
                </View>
                <View style={styles.jawLegendItem}>
                  <View style={[styles.jawLegendDot, styles.jawLegendDotPending]} />
                  <Text style={styles.jawLegendText}>Not Yet Erupted (Month window)</Text>
                </View>
                <View style={styles.jawLegendItem}>
                  <Text style={[styles.jawLegendText, { fontStyle: 'italic' }]}>R / L = Patient View</Text>
                </View>
              </View>
            </View>
          ))}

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
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
    marginBottom: 12,
  },
  teethSummaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  teethProgressBarBg: {
    height: 8,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  teethProgressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.success,
    borderRadius: 4,
  },
  teethBreakdownRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  teethBreakdownChip: {
    flex: 1,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  teethBreakdownChipLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
  },
  teethBreakdownChipVal: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginTop: 2,
  },
  nextTeethBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.radii.sm,
    marginTop: 2,
  },
  nextTeethText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
  },
  archTabsRow: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 3,
    marginBottom: 12,
  },
  archTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: THEME.radii.sm,
  },
  archTabBtnActive: {
    backgroundColor: THEME.colors.cardBackground,
    ...THEME.shadows.subtle,
  },
  archTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  archTabTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
  selectedToothCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 12,
    borderWidth: 1.5,
    borderColor: THEME.colors.primaryLight,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...THEME.shadows.subtle,
  },
  selectedToothLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  selectedToothIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toothIconWrapErupted: {
    backgroundColor: THEME.colors.success,
  },
  selectedToothTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  toothTypeBadge: {
    backgroundColor: THEME.colors.surfaceSubtle,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  toothTypeBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: THEME.colors.textMuted,
  },
  selectedToothSub: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  toggleEruptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radii.sm,
  },
  toggleEruptBtnAdd: {
    backgroundColor: THEME.colors.success,
  },
  toggleEruptBtnRemove: {
    backgroundColor: THEME.colors.dangerLight,
  },
  toggleEruptBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  toggleEruptBtnTextRemove: {
    color: THEME.colors.danger,
  },
  toothTapPromptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    marginBottom: 12,
  },
  toothTapPromptText: {
    fontSize: 11,
    color: THEME.colors.primaryDark,
    fontWeight: '600',
    flex: 1,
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
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.divider,
  },
  archTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  archBadge: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
  },
  archBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  jawArena: {
    height: 220,
    position: 'relative',
    marginVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gumArchUpper: {
    position: 'absolute',
    width: '84%',
    height: 180,
    top: 8,
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderWidth: 32,
    borderBottomWidth: 0,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
  },
  gumArchLower: {
    position: 'absolute',
    width: '84%',
    height: 180,
    bottom: 8,
    borderBottomLeftRadius: 120,
    borderBottomRightRadius: 120,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 32,
    borderTopWidth: 0,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF1F2',
  },
  dentalMidlineUpper: {
    position: 'absolute',
    top: 8,
    bottom: 45,
    left: '50%',
    width: 1,
    borderLeftWidth: 1,
    borderColor: '#FDA4AF',
    borderStyle: 'dashed',
  },
  dentalMidlineLower: {
    position: 'absolute',
    bottom: 8,
    top: 45,
    left: '50%',
    width: 1,
    borderLeftWidth: 1,
    borderColor: '#FDA4AF',
    borderStyle: 'dashed',
  },
  quadrantMarker: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FDA4AF',
  },
  quadrantText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#BE123C',
  },
  jawCenterLabelWrapUpper: {
    position: 'absolute',
    top: 75,
    alignItems: 'center',
  },
  jawCenterLabelWrapLower: {
    position: 'absolute',
    bottom: 75,
    alignItems: 'center',
  },
  jawCenterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9F1239',
  },
  jawCenterSubLabel: {
    fontSize: 9,
    color: '#BE123C',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
    marginTop: 1,
  },
  jawToothBtn: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateX: -16 }, { translateY: -15 }],
    ...THEME.shadows.subtle,
  },
  jawToothBtnMolar: {
    width: 32,
    height: 30,
    borderRadius: 8,
  },
  jawToothBtnCanine: {
    width: 29,
    height: 29,
    borderRadius: 14,
  },
  jawToothBtnIncisor: {
    width: 30,
    height: 28,
    borderRadius: 7,
  },
  jawToothBtnErupted: {
    backgroundColor: '#FFFFFF',
    borderColor: THEME.colors.success,
    borderWidth: 2,
  },
  jawToothBtnSelected: {
    borderColor: THEME.colors.primary,
    borderWidth: 2.5,
    transform: [{ translateX: -16 }, { translateY: -15 }, { scale: 1.18 }],
  },
  eruptedToothContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  eruptedToothDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: THEME.colors.success,
  },
  uneruptedToothContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  jawToothMonthText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#475569',
  },
  jawLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
    paddingHorizontal: 8,
  },
  jawLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  jawLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  jawLegendDotErupted: {
    backgroundColor: '#FFFFFF',
    borderColor: THEME.colors.success,
    borderWidth: 2,
  },
  jawLegendDotPending: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
    borderWidth: 1.5,
  },
  jawLegendText: {
    fontSize: 10,
    color: THEME.colors.textMuted,
    fontWeight: '600',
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
