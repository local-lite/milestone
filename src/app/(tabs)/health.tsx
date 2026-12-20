import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { AppThemeColors } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/Badge';
import { PRIMARY_TEETH } from '../../constants/teethData';
import { LogGrowthModal } from '../../components/LogGrowthModal';
import { LogMedicationModal } from '../../components/LogMedicationModal';
import { LogDoseModal } from '../../components/LogDoseModal';
import { ModalSheet, createFormStyles } from '../../components/ModalSheet';
import type { Medication, ToothPosition } from '../../types';
import { computeAge } from '../../utils/age';
import { parseMedicationSchedule } from '../../services/notificationService';

// Generous non-overlapping coordinates along dental arch
const UPPER_TEETH_COORDS = [
  { x: '14%', y: '79%' }, // 2nd Molar Left
  { x: '16.5%', y: '57%' }, // 1st Molar Left
  { x: '22.5%', y: '36%' }, // Canine Left
  { x: '32%', y: '20%' }, // Lateral Incisor Left
  { x: '43.5%', y: '12%' }, // Central Incisor Left
  { x: '56.5%', y: '12%' }, // Central Incisor Right
  { x: '68%', y: '20%' }, // Lateral Incisor Right
  { x: '77.5%', y: '36%' }, // Canine Right
  { x: '83.5%', y: '57%' }, // 1st Molar Right
  { x: '86%', y: '79%' }, // 2nd Molar Right
];

const LOWER_TEETH_COORDS = [
  { x: '14%', y: '13%' }, // 2nd Molar Left
  { x: '16.5%', y: '35%' }, // 1st Molar Left
  { x: '22.5%', y: '56%' }, // Canine Left
  { x: '32%', y: '72%' }, // Lateral Incisor Left
  { x: '43.5%', y: '80%' }, // Central Incisor Left
  { x: '56.5%', y: '80%' }, // Central Incisor Right
  { x: '68%', y: '72%' }, // Lateral Incisor Right
  { x: '77.5%', y: '56%' }, // Canine Right
  { x: '83.5%', y: '35%' }, // 1st Molar Right
  { x: '86%', y: '13%' }, // 2nd Molar Right
];

function getToothType(id: string): 'incisor' | 'canine' | 'molar' {
  if (id.includes('molar')) return 'molar';
  if (id.includes('canine')) return 'canine';
  return 'incisor';
}

export default function HealthScreen() {
  const {
    activeChild,
    updateChild,
    medications,
    growthRecords,
    teethRecords,
    toggleToothErupted,
    deleteGrowthRecord,
    toggleMedicationActive,
    deleteMedication,
    can,
    cannot,
    colors,
  } = useApp();

  const styles = useMemo(() => createStyles(colors), [colors]);
  const formStyles = useMemo(() => createFormStyles(colors), [colors]);
  const [allergiesModalOpen, setAllergiesModalOpen] = useState(false);
  const [allergiesDraft, setAllergiesDraft] = useState('');

  const openEditAllergies = () => {
    setAllergiesDraft((activeChild?.allergies || []).join(', '));
    setAllergiesModalOpen(true);
  };

  const saveAllergies = () => {
    if (!activeChild) return;
    const parsed = allergiesDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateChild(activeChild.id, { allergies: parsed });
    setAllergiesModalOpen(false);
  };

  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [activeSubTab, setActiveSubTab] = useState<'meds' | 'growth' | 'teeth'>(
    'meds',
  );

  useEffect(() => {
    if (tab === 'meds' || tab === 'growth' || tab === 'teeth') {
      Promise.resolve().then(() => setActiveSubTab(tab));
    }
  }, [tab]);
  const [activeJawTab, setActiveJawTab] = useState<'both' | 'upper' | 'lower'>(
    'both',
  );
  const [recordSearch, setRecordSearch] = useState('');
  const normalizedRecordSearch = recordSearch.trim().toLowerCase();
  const filteredMedications = medications
    .filter((med) =>
      [med.name, med.dosage, med.frequency, med.reason, med.route, med.notes]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(normalizedRecordSearch),
        ),
    )
    .sort((a, b) => Number(b.isActive) - Number(a.isActive));
  const filteredGrowthRecords = growthRecords.filter((record) =>
    [
      record.date,
      record.notes,
      record.weightKg,
      record.heightCm,
      record.headCircumferenceCm,
    ]
      .filter((value) => value !== null && value !== undefined)
      .some((value) =>
        String(value).toLowerCase().includes(normalizedRecordSearch),
      ),
  );

  // Modals
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [selectedDoseMed, setSelectedDoseMed] = useState<Medication | null>(
    null,
  );
  const [historyMedId, setHistoryMedId] = useState<string | null>(null);
  const [openMedMenuId, setOpenMedMenuId] = useState<string | null>(null);
  const historyMed = medications.find((m) => m.id === historyMedId) ?? null;

  // Teeth calculation
  const totalTeeth = PRIMARY_TEETH.length; // 20
  const eruptedTeethCount = teethRecords.filter((t) => t.isErupted).length;
  const upperEruptedCount = teethRecords.filter(
    (t) => t.isErupted && t.toothId.startsWith('upper_'),
  ).length;
  const lowerEruptedCount = teethRecords.filter(
    (t) => t.isErupted && t.toothId.startsWith('lower_'),
  ).length;

  const incisorsErupted = teethRecords.filter(
    (t) =>
      t.isErupted &&
      (t.toothId.includes('central') || t.toothId.includes('lateral')),
  ).length;
  const caninesErupted = teethRecords.filter(
    (t) => t.isErupted && t.toothId.includes('canine'),
  ).length;
  const molarsErupted = teethRecords.filter(
    (t) => t.isErupted && t.toothId.includes('molar'),
  ).length;

  const childAgeInfo = activeChild?.birthDate
    ? computeAge(activeChild.birthDate)
    : null;
  const nextTooth = PRIMARY_TEETH.find(
    (t) => !teethRecords.some((r) => r.toothId === t.id && r.isErupted),
  );

  const handleToothSelect = (toothId: ToothPosition, name: string) => {
    handleToothPress(toothId, name);
  };

  const handleToothPress = (toothId: ToothPosition, name: string) => {
    if (cannot('update', 'teeth')) {
      Alert.alert(
        'Read-Only Access',
        'You are viewing in read-only mode (Viewer).',
      );
      return;
    }
    const existing = teethRecords.find((t) => t.toothId === toothId);
    const willBeErupted = !existing?.isErupted;

    Alert.alert(
      name,
      willBeErupted
        ? 'Has this tooth come in today?'
        : 'Mark this tooth as not in yet?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: willBeErupted ? 'Yes, Came In' : 'Mark Not In Yet',
          onPress: () => toggleToothErupted(toothId),
        },
      ],
    );
  };

  const handleDeleteGrowth = (id: string, date: string) => {
    Alert.alert('Delete Measurement', `Delete growth record for ${date}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteGrowthRecord(id),
      },
    ]);
  };

  const handleArchiveMed = (med: Medication) => {
    Alert.alert(
      med.isActive ? 'Archive Medication' : 'Restore Medication',
      med.isActive
        ? `Archive ${med.name}? Its full dose history will be kept.`
        : `Restore ${med.name} to active medications?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: med.isActive ? 'Archive' : 'Restore',
          onPress: () => toggleMedicationActive(med.id),
        },
      ],
    );
  };

  const handleDeleteMed = (id: string, name: string) => {
    Alert.alert(
      'Delete Medication',
      `Permanently delete ${name} and its dose history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMedication(id),
        },
      ],
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />
      {activeChild ? (
        <>
          {/* Segmented Sub-Tab Switcher */}
          <View
            style={[
              styles.subTabWrapper,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.outlineVariant,
              },
            ]}
          >
            <View
              style={[
                styles.subTabs,
                { backgroundColor: colors.surfaceVariant },
              ]}
            >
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
                      isSelected && [
                        styles.subTabBtnActive,
                        { backgroundColor: colors.surface },
                      ],
                    ]}
                    onPress={() => setActiveSubTab(t.id as any)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={t.icon as any}
                      size={15}
                      color={
                        isSelected ? colors.primary : colors.onSurfaceVariant
                      }
                    />
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      style={[
                        styles.subTabText,
                        { color: colors.onSurfaceVariant },
                        isSelected && [
                          styles.subTabTextActive,
                          { color: colors.primary },
                        ],
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {(activeSubTab === 'meds' || activeSubTab === 'growth') &&
          activeChild ? (
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={colors.onSurfaceVariant}
              />
              <TextInput
                accessibilityLabel={`Search ${activeSubTab === 'meds' ? 'medications' : 'growth records'}`}
                placeholder={
                  activeSubTab === 'meds'
                    ? 'Search medications'
                    : 'Search measurements, dates, notes'
                }
                placeholderTextColor={colors.onSurfaceVariant}
                value={recordSearch}
                onChangeText={setRecordSearch}
                style={[styles.searchInput, { color: colors.onSurface }]}
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
            </View>
          ) : null}

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* ================= MEDICATIONS SUB-TAB ================= */}
            {activeSubTab === 'meds' &&
              (!activeChild ? (
                <View style={styles.emptyCard}>
                  <Ionicons
                    name="medical-outline"
                    size={44}
                    color={colors.onSurfaceVariant}
                  />
                  <Text style={styles.emptyCardTitle}>No Child Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    Select or add a child profile in the header to manage
                    prescriptions, vitamins, and supplements.
                  </Text>
                </View>
              ) : (
                <View>
                  {/* Allergies Banner */}
                  {activeChild && (
                    <View
                      style={[
                        styles.allergyBanner,
                        (!activeChild.allergies ||
                          activeChild.allergies.length === 0) && {
                          backgroundColor: colors.surfaceVariant,
                          borderColor: colors.outlineVariant,
                        },
                      ]}
                    >
                      <Ionicons
                        name={
                          activeChild.allergies &&
                          activeChild.allergies.length > 0
                            ? 'warning'
                            : 'shield-checkmark-outline'
                        }
                        size={20}
                        color={
                          activeChild.allergies &&
                          activeChild.allergies.length > 0
                            ? colors.error
                            : colors.onSurfaceVariant
                        }
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.allergyBannerTitle,
                            (!activeChild.allergies ||
                              activeChild.allergies.length === 0) && {
                              color: colors.onSurface,
                            },
                          ]}
                        >
                          {activeChild.allergies &&
                          activeChild.allergies.length > 0
                            ? 'Known Drug & Food Allergies'
                            : 'No Known Allergies'}
                        </Text>
                        {activeChild.allergies &&
                          activeChild.allergies.length > 0 && (
                            <Text style={styles.allergyBannerDesc}>
                              {activeChild.allergies.join(' • ')}
                            </Text>
                          )}
                      </View>
                      {can('update', 'children') && (
                        <TouchableOpacity
                          onPress={openEditAllergies}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={{ padding: 4 }}
                        >
                          <Ionicons
                            name="create-outline"
                            size={18}
                            color={
                              activeChild.allergies &&
                              activeChild.allergies.length > 0
                                ? colors.error
                                : colors.primary
                            }
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                  {/* Header with Add Button */}
                  <View style={styles.sectionHeaderRow}>
                    <View>
                      <Text style={styles.sectionTitle}>
                        Prescriptions & Supplements
                      </Text>
                      <Text style={styles.sectionSubtitle}>
                        {medications.filter((m) => m.isActive).length} active
                        medication(s)
                      </Text>
                    </View>
                    {can('create', 'medications') ? (
                      <TouchableOpacity
                        style={styles.addPrimaryBtn}
                        onPress={() => setMedModalOpen(true)}
                      >
                        <Ionicons
                          name="add"
                          size={18}
                          color={colors.onPrimary}
                        />
                        <Text style={styles.addPrimaryBtnText}>Add Med</Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.readOnlyTag}>
                        <Ionicons
                          name="eye-outline"
                          size={13}
                          color="#7E22CE"
                        />
                        <Text style={styles.readOnlyTagText}>Read-Only</Text>
                      </View>
                    )}
                  </View>

                  {filteredMedications.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Ionicons
                        name="medical-outline"
                        size={36}
                        color={colors.onSurfaceVariant}
                      />
                      <Text style={styles.emptyCardTitle}>
                        {normalizedRecordSearch
                          ? 'No Matching Medications'
                          : 'No Medications Logged'}
                      </Text>
                      <Text style={styles.emptyCardSubtitle}>
                        {normalizedRecordSearch
                          ? 'Try a different search term.'
                          : 'Track ongoing vitamins, antibiotics, allergy drops, or pain relief.'}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.cardsList}>
                      {filteredMedications.map((med) => {
                        const lastDoseStr = med.lastDoseTime
                          ? new Date(med.lastDoseTime).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              month: 'short',
                              day: 'numeric',
                            })
                          : null;

                        const schedule = parseMedicationSchedule(med);
                        const isMenuOpen = openMedMenuId === med.id;

                        return (
                          <View
                            key={med.id}
                            style={{
                              position: 'relative',
                              zIndex: isMenuOpen ? 50 : 1,
                            }}
                          >
                            <View
                              style={[
                                styles.medCard,
                                !med.isActive && styles.medCardInactive,
                              ]}
                            >
                              <View style={styles.medCardTop}>
                                <View style={styles.medTitleBlock}>
                                  <Text style={styles.medCardName}>
                                    {med.name}
                                  </Text>
                                  <Text style={styles.medCardDosage}>
                                    {med.dosage} • {med.frequency}
                                  </Text>
                                </View>
                                <View
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  <Badge
                                    label={med.isActive ? 'Active' : 'Archived'}
                                    variant={med.isActive ? 'teal' : 'neutral'}
                                    size="sm"
                                  />
                                  <TouchableOpacity
                                    style={styles.medMenuBtn}
                                    onPress={() =>
                                      setOpenMedMenuId(
                                        isMenuOpen ? null : med.id,
                                      )
                                    }
                                    hitSlop={{
                                      top: 8,
                                      bottom: 8,
                                      left: 8,
                                      right: 8,
                                    }}
                                  >
                                    <Ionicons
                                      name="ellipsis-vertical"
                                      size={18}
                                      color={colors.onSurfaceVariant}
                                    />
                                  </TouchableOpacity>
                                </View>
                              </View>

                              {/* Indication / Route info */}
                              <View style={styles.medMetaRow}>
                                <View style={styles.medMetaPill}>
                                  <Text style={styles.medMetaPillText}>
                                    {med.route}
                                  </Text>
                                </View>
                                <Text
                                  style={styles.medReasonText}
                                  numberOfLines={1}
                                >
                                  For: {med.reason}
                                </Text>
                              </View>

                              {med.notes ? (
                                <Text
                                  style={styles.medNotesText}
                                >{`"${med.notes}"`}</Text>
                              ) : null}

                              {/* Last Dose & Next Alarm Info */}
                              <View style={styles.medFooter}>
                                <View style={{ flex: 1, paddingRight: 6 }}>
                                  <View style={styles.lastDoseBlock}>
                                    <Ionicons
                                      name="time-outline"
                                      size={13}
                                      color={colors.onSurfaceVariant}
                                    />
                                    <Text style={styles.lastDoseText}>
                                      {lastDoseStr
                                        ? `Last dose: ${lastDoseStr}`
                                        : 'No dose recorded yet'}
                                    </Text>
                                  </View>

                                  {med.isActive && (
                                    <View
                                      style={[
                                        styles.lastDoseBlock,
                                        { marginTop: 3 },
                                      ]}
                                    >
                                      <Ionicons
                                        name={
                                          schedule.isOverdue
                                            ? 'alert-circle'
                                            : 'alarm-outline'
                                        }
                                        size={13}
                                        color={
                                          schedule.isOverdue
                                            ? colors.warning
                                            : colors.primary
                                        }
                                      />
                                      <Text
                                        style={[
                                          styles.lastDoseText,
                                          {
                                            color: schedule.isOverdue
                                              ? colors.warning
                                              : colors.primary,
                                            fontWeight: '600',
                                          },
                                        ]}
                                      >
                                        {schedule.statusLabel}
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <View style={styles.medActionsRow}>
                                  {med.isActive &&
                                    can('update', 'medications') && (
                                      <TouchableOpacity
                                        style={styles.giveDoseBtn}
                                        onPress={() => {
                                          setOpenMedMenuId(null);
                                          setSelectedDoseMed(med);
                                        }}
                                      >
                                        <Ionicons
                                          name="checkmark-circle"
                                          size={15}
                                          color={colors.onPrimary}
                                        />
                                        <Text style={styles.giveDoseBtnText}>
                                          Log Dose
                                        </Text>
                                      </TouchableOpacity>
                                    )}
                                </View>
                              </View>
                            </View>

                            {isMenuOpen && (
                              <View style={styles.medDropdown}>
                                <TouchableOpacity
                                  style={styles.medDropdownItem}
                                  onPress={() => {
                                    setOpenMedMenuId(null);
                                    setHistoryMedId(med.id);
                                  }}
                                >
                                  <Ionicons
                                    name="time-outline"
                                    size={17}
                                    color={colors.onSurface}
                                  />
                                  <Text style={styles.medDropdownText}>
                                    View History
                                  </Text>
                                </TouchableOpacity>
                                {can('update', 'medications') && (
                                  <TouchableOpacity
                                    style={[
                                      styles.medDropdownItem,
                                      {
                                        borderTopWidth:
                                          StyleSheet.hairlineWidth,
                                        borderTopColor: colors.outlineVariant,
                                      },
                                    ]}
                                    onPress={() => {
                                      setOpenMedMenuId(null);
                                      handleArchiveMed(med);
                                    }}
                                  >
                                    <Ionicons
                                      name={
                                        med.isActive
                                          ? 'archive-outline'
                                          : 'refresh-outline'
                                      }
                                      size={17}
                                      color={colors.onSurface}
                                    />
                                    <Text style={styles.medDropdownText}>
                                      {med.isActive ? 'Archive' : 'Restore'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                                {can('delete', 'medications') && (
                                  <TouchableOpacity
                                    style={[
                                      styles.medDropdownItem,
                                      {
                                        borderTopWidth:
                                          StyleSheet.hairlineWidth,
                                        borderTopColor: colors.outlineVariant,
                                      },
                                    ]}
                                    onPress={() => {
                                      setOpenMedMenuId(null);
                                      handleDeleteMed(med.id, med.name);
                                    }}
                                  >
                                    <Ionicons
                                      name="trash-outline"
                                      size={17}
                                      color={colors.error}
                                    />
                                    <Text
                                      style={[
                                        styles.medDropdownText,
                                        { color: colors.error },
                                      ]}
                                    >
                                      Delete
                                    </Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              ))}

            {/* ================= GROWTH VITALS SUB-TAB ================= */}
            {activeSubTab === 'growth' &&
              (!activeChild ? (
                <View style={styles.emptyCard}>
                  <Ionicons
                    name="scale-outline"
                    size={44}
                    color={colors.onSurfaceVariant}
                  />
                  <Text style={styles.emptyCardTitle}>No Child Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    Select or add a child profile in the header to record and
                    track pediatric growth measurements.
                  </Text>
                </View>
              ) : (
                <View>
                  <View style={styles.sectionHeaderRow}>
                    <View>
                      <Text style={styles.sectionTitle}>
                        Growth Measurements
                      </Text>
                      <Text style={styles.sectionSubtitle}>
                        Weight, height & head circumference
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.addPrimaryBtn}
                      onPress={() => setGrowthModalOpen(true)}
                    >
                      <Ionicons name="add" size={18} color={colors.onPrimary} />
                      <Text style={styles.addPrimaryBtnText}>Log Vitals</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Latest Measurement Highlights */}
                  {growthRecords.length > 0 && (
                    <View style={styles.growthSummaryRow}>
                      <View style={styles.growthMetricBox}>
                        <Text style={styles.growthMetricLabel}>
                          Current Weight
                        </Text>
                        <Text style={styles.growthMetricVal}>
                          {growthRecords[0].weightKg
                            ? `${growthRecords[0].weightKg} kg`
                            : '—'}
                        </Text>
                        <Text style={styles.growthMetricDate}>
                          Measured {growthRecords[0].date}
                        </Text>
                      </View>

                      <View style={styles.growthMetricBox}>
                        <Text style={styles.growthMetricLabel}>
                          Current Height
                        </Text>
                        <Text style={styles.growthMetricVal}>
                          {growthRecords[0].heightCm
                            ? `${growthRecords[0].heightCm} cm`
                            : '—'}
                        </Text>
                        <Text style={styles.growthMetricDate}>
                          Measured {growthRecords[0].date}
                        </Text>
                      </View>

                      <View style={styles.growthMetricBox}>
                        <Text style={styles.growthMetricLabel}>Head Size</Text>
                        <Text style={styles.growthMetricVal}>
                          {growthRecords[0].headCircumferenceCm
                            ? `${growthRecords[0].headCircumferenceCm} cm`
                            : '—'}
                        </Text>
                        <Text style={styles.growthMetricDate}>
                          Measured {growthRecords[0].date}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Growth History List or Empty State */}
                  {filteredGrowthRecords.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Ionicons
                        name="scale-outline"
                        size={36}
                        color={colors.onSurfaceVariant}
                      />
                      <Text style={styles.emptyCardTitle}>
                        {normalizedRecordSearch
                          ? 'No Matching Measurements'
                          : 'No Growth Records'}
                      </Text>
                      <Text style={styles.emptyCardSubtitle}>
                        {normalizedRecordSearch
                          ? 'Try another date, measurement, or note.'
                          : 'Log your child’s weight, height, and head circumference to monitor their physical development over time.'}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.growthHistoryCard}>
                      <Text style={styles.historyCardTitle}>
                        Measurement History
                      </Text>
                      {filteredGrowthRecords.map((item) => {
                        const index = growthRecords.findIndex(
                          (record) => record.id === item.id,
                        );
                        const isLatest = index === 0;
                        return (
                          <View key={item.id} style={styles.growthHistoryItem}>
                            <View style={styles.growthItemLeft}>
                              <View style={styles.dateCol}>
                                <Text style={styles.growthDate}>
                                  {item.date}
                                </Text>
                                {isLatest && (
                                  <Badge
                                    label="Latest"
                                    variant="primary"
                                    size="sm"
                                  />
                                )}
                              </View>
                              <View style={styles.vitalsRow}>
                                {item.weightKg ? (
                                  <Text style={styles.vitalTag}>
                                    ⚖️ {item.weightKg} kg
                                  </Text>
                                ) : null}
                                {item.heightCm ? (
                                  <Text style={styles.vitalTag}>
                                    📏 {item.heightCm} cm
                                  </Text>
                                ) : null}
                                {item.headCircumferenceCm ? (
                                  <Text style={styles.vitalTag}>
                                    🧢 {item.headCircumferenceCm} cm
                                  </Text>
                                ) : null}
                              </View>
                              {item.notes ? (
                                <Text style={styles.growthNotesText}>
                                  {item.notes}
                                </Text>
                              ) : null}
                            </View>
                            <TouchableOpacity
                              onPress={() =>
                                handleDeleteGrowth(item.id, item.date)
                              }
                              style={styles.deleteGrowthBtn}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={16}
                                color={colors.onSurfaceVariant}
                              />
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              ))}

            {/* ================= TEETH CHART SUB-TAB ================= */}
            {activeSubTab === 'teeth' &&
              (!activeChild ? (
                <View style={styles.emptyCard}>
                  <Ionicons
                    name="happy-outline"
                    size={44}
                    color={colors.onSurfaceVariant}
                  />
                  <Text style={styles.emptyCardTitle}>No Child Selected</Text>
                  <Text style={styles.emptyCardSubtitle}>
                    Select or add a child profile in the header to track baby
                    teeth eruption and view their anatomical dental chart.
                  </Text>
                </View>
              ) : (
                <View>
                  {/* Teething Progress & Milestone Summary */}
                  <View style={styles.teethSummaryBanner}>
                    <View style={styles.teethSummaryTopRow}>
                      <View style={styles.teethSummaryLeft}>
                        <Text style={styles.teethBannerTitle}>Baby Teeth</Text>
                        <Text style={styles.teethBannerSubtitle}>
                          {eruptedTeethCount} of {totalTeeth} teeth erupted (
                          {Math.round((eruptedTeethCount / totalTeeth) * 100)}%)
                          {childAgeInfo ? ` • ${childAgeInfo.formatted}` : ''}
                        </Text>
                      </View>
                      <View style={styles.teethCountBadge}>
                        <Text style={styles.teethCountText}>
                          {eruptedTeethCount} / 20
                        </Text>
                      </View>
                    </View>

                    {/* Progress Bar */}
                    <View style={styles.teethProgressBarBg}>
                      <View
                        style={[
                          styles.teethProgressBarFill,
                          {
                            width: `${Math.max(6, (eruptedTeethCount / totalTeeth) * 100)}%`,
                          },
                        ]}
                      />
                    </View>

                    {/* Category Breakdown Chips */}
                    <View style={styles.teethBreakdownRow}>
                      <View style={styles.teethBreakdownChip}>
                        <Text style={styles.teethBreakdownChipLabel}>
                          Incisors
                        </Text>
                        <Text style={styles.teethBreakdownChipVal}>
                          {incisorsErupted} / 8
                        </Text>
                      </View>
                      <View style={styles.teethBreakdownChip}>
                        <Text style={styles.teethBreakdownChipLabel}>
                          Canines
                        </Text>
                        <Text style={styles.teethBreakdownChipVal}>
                          {caninesErupted} / 4
                        </Text>
                      </View>
                      <View style={styles.teethBreakdownChip}>
                        <Text style={styles.teethBreakdownChipLabel}>
                          Molars
                        </Text>
                        <Text style={styles.teethBreakdownChipVal}>
                          {molarsErupted} / 8
                        </Text>
                      </View>
                    </View>

                    {/* Next Expected Teething Insight */}
                    {nextTooth && (
                      <View style={styles.nextTeethBanner}>
                        <Ionicons name="sparkles" size={14} color="#D97706" />
                        <Text style={styles.nextTeethText}>
                          Next to watch:{' '}
                          <Text style={{ fontWeight: '700' }}>
                            {nextTooth.name.replace(/^(Upper|Lower) /, '')}
                          </Text>{' '}
                          ({nextTooth.typicalEruptionMonthRange[0]}–
                          {nextTooth.typicalEruptionMonthRange[1]} mo)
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
                          style={[
                            styles.archTabBtn,
                            isSelected && styles.archTabBtnActive,
                          ]}
                          onPress={() => setActiveJawTab(tab.id as any)}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.archTabText,
                              isSelected && styles.archTabTextActive,
                            ]}
                          >
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.toothTapPromptCard}>
                    <Ionicons
                      name="finger-print-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text style={styles.toothTapPromptText}>
                      Tap any tooth to mark whether it has come in.
                    </Text>
                  </View>

                  {/* Upper Arch (Maxilla) */}
                  {(activeJawTab === 'both' || activeJawTab === 'upper') && (
                    <View style={styles.archCard}>
                      <View style={styles.archHeader}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Ionicons
                            name="arrow-up-circle-outline"
                            size={18}
                            color={colors.primary}
                          />
                          <Text style={styles.archTitle}>
                            Upper Jaw (Maxilla)
                          </Text>
                        </View>
                        <View style={styles.archBadge}>
                          <Text style={styles.archBadgeText}>
                            {upperEruptedCount} / 10 Erupted
                          </Text>
                        </View>
                      </View>

                      <View style={styles.jawArena}>
                        {/* Horseshoe Gum Arch */}
                        <View style={styles.gumArchUpper} />

                        {/* Dental Midline */}
                        <View style={styles.dentalMidlineUpper} />

                        {/* Patient Quadrant Orientation (R on Left, L on Right) */}
                        <View
                          style={[
                            styles.quadrantMarker,
                            { left: 8, top: '48%' },
                          ]}
                        >
                          <Text style={styles.quadrantText}>R</Text>
                        </View>
                        <View
                          style={[
                            styles.quadrantMarker,
                            { right: 8, top: '48%' },
                          ]}
                        >
                          <Text style={styles.quadrantText}>L</Text>
                        </View>

                        {/* Center Palate Label */}
                        <View style={styles.jawCenterLabelWrapUpper}>
                          <Text style={styles.jawCenterLabel}>Upper Arch</Text>
                          <Text style={styles.jawCenterSubLabel}>MAXILLA</Text>
                        </View>

                        {/* 10 Upper Teeth with Spaced Coordinates */}
                        {PRIMARY_TEETH.filter((t) => t.jaw === 'upper').map(
                          (tooth, idx) => {
                            const coord = UPPER_TEETH_COORDS[idx];
                            const record = teethRecords.find(
                              (r) => r.toothId === tooth.id,
                            );
                            const isErupted = !!record?.isErupted;
                            const isSelected = false;
                            const toothType = getToothType(tooth.id);

                            return (
                              <TouchableOpacity
                                key={tooth.id}
                                style={[
                                  styles.jawToothBtn,
                                  toothType === 'molar' &&
                                    styles.jawToothBtnMolar,
                                  toothType === 'canine' &&
                                    styles.jawToothBtnCanine,
                                  toothType === 'incisor' &&
                                    styles.jawToothBtnIncisor,
                                  { left: coord.x as any, top: coord.y as any },
                                  isErupted && styles.jawToothBtnErupted,
                                  isSelected && styles.jawToothBtnSelected,
                                ]}
                                onPress={() =>
                                  handleToothSelect(tooth.id, tooth.name)
                                }
                                activeOpacity={0.7}
                              >
                                {isErupted ? (
                                  <View style={styles.eruptedToothContent}>
                                    <Ionicons
                                      name="happy"
                                      size={16}
                                      color={colors.success}
                                    />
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
                          },
                        )}
                      </View>
                    </View>
                  )}

                  {/* Lower Arch (Mandible) */}
                  {(activeJawTab === 'both' || activeJawTab === 'lower') && (
                    <View
                      style={[
                        styles.archCard,
                        activeJawTab === 'both' && { marginTop: 14 },
                      ]}
                    >
                      <View style={styles.archHeader}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Ionicons
                            name="arrow-down-circle-outline"
                            size={18}
                            color={colors.tertiary}
                          />
                          <Text style={styles.archTitle}>
                            Lower Jaw (Mandible)
                          </Text>
                        </View>
                        <View style={styles.archBadge}>
                          <Text style={styles.archBadgeText}>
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
                        <View
                          style={[
                            styles.quadrantMarker,
                            { left: 8, top: '48%' },
                          ]}
                        >
                          <Text style={styles.quadrantText}>R</Text>
                        </View>
                        <View
                          style={[
                            styles.quadrantMarker,
                            { right: 8, top: '48%' },
                          ]}
                        >
                          <Text style={styles.quadrantText}>L</Text>
                        </View>

                        {/* Center Tongue Label */}
                        <View style={styles.jawCenterLabelWrapLower}>
                          <Text style={styles.jawCenterLabel}>Lower Arch</Text>
                          <Text style={styles.jawCenterSubLabel}>MANDIBLE</Text>
                        </View>

                        {/* 10 Lower Teeth with Spaced Coordinates */}
                        {PRIMARY_TEETH.filter((t) => t.jaw === 'lower').map(
                          (tooth, idx) => {
                            const coord = LOWER_TEETH_COORDS[idx];
                            const record = teethRecords.find(
                              (r) => r.toothId === tooth.id,
                            );
                            const isErupted = !!record?.isErupted;
                            const isSelected = false;
                            const toothType = getToothType(tooth.id);

                            return (
                              <TouchableOpacity
                                key={tooth.id}
                                style={[
                                  styles.jawToothBtn,
                                  toothType === 'molar' &&
                                    styles.jawToothBtnMolar,
                                  toothType === 'canine' &&
                                    styles.jawToothBtnCanine,
                                  toothType === 'incisor' &&
                                    styles.jawToothBtnIncisor,
                                  { left: coord.x as any, top: coord.y as any },
                                  isErupted && styles.jawToothBtnErupted,
                                  isSelected && styles.jawToothBtnSelected,
                                ]}
                                onPress={() =>
                                  handleToothSelect(tooth.id, tooth.name)
                                }
                                activeOpacity={0.7}
                              >
                                {isErupted ? (
                                  <View style={styles.eruptedToothContent}>
                                    <Ionicons
                                      name="happy"
                                      size={16}
                                      color={colors.success}
                                    />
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
                          },
                        )}
                      </View>
                    </View>
                  )}

                  {/* Dental Orientation Legend */}
                  <View style={styles.jawLegendRow}>
                    <View style={styles.jawLegendItem}>
                      <View
                        style={[
                          styles.jawLegendDot,
                          styles.jawLegendDotErupted,
                        ]}
                      />
                      <Text style={styles.jawLegendText}>Came In</Text>
                    </View>
                    <View style={styles.jawLegendItem}>
                      <View
                        style={[
                          styles.jawLegendDot,
                          styles.jawLegendDotPending,
                        ]}
                      />
                      <Text style={styles.jawLegendText}>
                        Expected Window (Months)
                      </Text>
                    </View>
                    <View style={styles.jawLegendItem}>
                      <Text
                        style={[styles.jawLegendText, { fontStyle: 'italic' }]}
                      >
                        R / L = Patient View
                      </Text>
                    </View>
                  </View>
                </View>
              ))}

            <View style={{ height: 40 }} />
          </ScrollView>
        </>
      ) : (
        <EmptyState
          icon="person-add-outline"
          title="No child selected"
          message="Add or select a child profile to manage medications, growth, and teeth."
        />
      )}

      {/* Modals */}
      <LogGrowthModal
        visible={growthModalOpen}
        onClose={() => setGrowthModalOpen(false)}
      />
      {medModalOpen && (
        <LogMedicationModal
          visible={medModalOpen}
          onClose={() => setMedModalOpen(false)}
        />
      )}
      {selectedDoseMed && (
        <LogDoseModal
          visible={!!selectedDoseMed}
          medication={selectedDoseMed}
          onClose={() => setSelectedDoseMed(null)}
        />
      )}
      <ModalSheet
        visible={!!historyMed}
        title={historyMed ? historyMed.name : 'Medication History'}
        subtitle={
          historyMed
            ? `${historyMed.dosage} • ${historyMed.frequency} • ${historyMed.isActive ? 'Active' : 'Archived'}`
            : undefined
        }
        onClose={() => setHistoryMedId(null)}
      >
        {historyMed && (
          <View style={{ gap: 12 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                padding: 12,
                borderRadius: 12,
                backgroundColor: colors.surfaceVariant,
              }}
            >
              <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>
                Started {historyMed.startDate}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: colors.onSurface,
                }}
              >
                {historyMed.doseHistory.length} dose
                {historyMed.doseHistory.length === 1 ? '' : 's'} logged
              </Text>
            </View>

            {historyMed.doseHistory.length === 0 ? (
              <Text
                style={{
                  fontSize: 14,
                  color: colors.onSurfaceVariant,
                  textAlign: 'center',
                  paddingVertical: 20,
                }}
              >
                No doses recorded yet for this medication.
              </Text>
            ) : (
              <View style={{ gap: 8 }}>
                {historyMed.doseHistory.map((dose) => {
                  const dt = new Date(dose.timestamp);
                  const formatted = dt.toLocaleString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <View
                      key={dose.id}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: colors.outlineVariant,
                        backgroundColor: colors.surface,
                        gap: 4,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            color: colors.onSurface,
                          }}
                        >
                          {formatted}
                        </Text>
                        {dose.givenBy ? (
                          <Text
                            style={{
                              fontSize: 12,
                              color: colors.primary,
                              fontWeight: '600',
                            }}
                          >
                            By {dose.givenBy}
                          </Text>
                        ) : null}
                      </View>
                      {dose.notes ? (
                        <Text
                          style={{
                            fontSize: 13,
                            color: colors.onSurfaceVariant,
                          }}
                        >
                          {dose.notes}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ModalSheet>
      <ModalSheet
        visible={allergiesModalOpen}
        title="Edit Allergies"
        subtitle="Separate multiple allergies with commas"
        onClose={() => setAllergiesModalOpen(false)}
        onSave={saveAllergies}
        saveLabel="Save Allergies"
      >
        <View style={formStyles.fieldGroup}>
          <Text style={formStyles.label}>Known Drug &amp; Food Allergies</Text>
          <TextInput
            style={[formStyles.input, formStyles.textArea]}
            placeholder="e.g. Peanuts, Amoxicillin (leave blank if none)"
            placeholderTextColor={colors.onSurfaceVariant}
            value={allergiesDraft}
            onChangeText={setAllergiesDraft}
            multiline
          />
        </View>
      </ModalSheet>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    subTabWrapper: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
      paddingVertical: 10,
      paddingHorizontal: 16,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 0,
      marginTop: 4,
      paddingHorizontal: 12,
      minHeight: 44,
      borderWidth: 1,
      borderRadius: 0,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 9,
      fontSize: 14,
    },
    subTabs: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 10,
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
      borderRadius: 6,
      minWidth: 0,
    },
    subTabBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    subTabText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      flexShrink: 1,
      textAlign: 'center',
    },
    subTabTextActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    body: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    allergyBanner: {
      flexDirection: 'row',
      backgroundColor: colors.errorContainer,
      borderWidth: 1,
      borderColor: colors.error,
      borderRadius: 14,
      padding: 12,
      gap: 10,
      marginBottom: 16,
      alignItems: 'center',
    },
    allergyBannerTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.error,
    },
    allergyBannerDesc: {
      fontSize: 11,
      color: colors.onErrorContainer,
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
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    sectionSubtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
    },
    addPrimaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
    },
    addPrimaryBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 30,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    emptyCardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
      marginTop: 10,
    },
    emptyCardSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 4,
      maxWidth: 260,
    },
    cardsList: {
      gap: 12,
    },
    medCard: {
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
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    medCardDosage: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    medMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8,
    },
    medMetaPill: {
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    medMetaPillText: {
      fontSize: 10,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    medReasonText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      flex: 1,
      fontWeight: '500',
    },
    medNotesText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      fontStyle: 'italic',
      marginBottom: 10,
    },
    medFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
    },
    lastDoseBlock: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flex: 1,
    },
    lastDoseText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '500',
    },
    medActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    medMenuBtn: {
      padding: 6,
    },
    medDropdown: {
      position: 'absolute',
      top: 44,
      right: 12,
      zIndex: 60,
      minWidth: 156,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      backgroundColor: colors.surface,
      overflow: 'hidden',
      elevation: 8,
      shadowColor: '#000',
      shadowOpacity: 0.16,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
    },
    medDropdownItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    medDropdownText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.onSurface,
    },
    giveDoseBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.secondary,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 10,
    },
    giveDoseBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    growthSummaryRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 16,
    },
    growthMetricBox: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    growthMetricLabel: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      fontWeight: '600',
    },
    growthMetricVal: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.onSurface,
      marginVertical: 2,
    },
    growthMetricDate: {
      fontSize: 9,
      color: colors.onSurfaceVariant,
    },
    growthHistoryCard: {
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
    historyCardTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
      marginBottom: 12,
    },
    growthHistoryItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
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
      color: colors.onSurface,
    },
    vitalsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    vitalTag: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '500',
    },
    growthNotesText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 3,
      fontStyle: 'italic',
    },
    deleteGrowthBtn: {
      padding: 6,
    },
    teethSummaryBanner: {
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
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    teethBannerSubtitle: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    teethCountBadge: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 9999,
    },
    teethCountText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.primary,
    },
    teethProgressBarBg: {
      height: 8,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 4,
      overflow: 'hidden',
      marginBottom: 12,
    },
    teethProgressBarFill: {
      height: '100%',
      backgroundColor: colors.success,
      borderRadius: 4,
    },
    teethBreakdownRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 10,
    },
    teethBreakdownChip: {
      flex: 1,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 10,
      paddingVertical: 8,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    teethBreakdownChipLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
    },
    teethBreakdownChipVal: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
      marginTop: 2,
    },
    nextTeethBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.warningContainer,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 6,
      marginTop: 2,
    },
    nextTeethText: {
      fontSize: 11,
      color: colors.warning,
      flex: 1,
    },
    archTabsRow: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 10,
      padding: 3,
      marginBottom: 12,
    },
    archTabBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      borderRadius: 6,
    },
    archTabBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    archTabText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    archTabTextActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    toothTapPromptCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      marginBottom: 12,
    },
    toothTapPromptText: {
      fontSize: 11,
      color: colors.primary,
      fontWeight: '600',
      flex: 1,
    },
    archCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    archHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    archTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
    },
    archBadge: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9999,
    },
    archBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.primary,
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
      borderColor: colors.outlineVariant,
      backgroundColor: colors.surfaceVariant,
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
      borderColor: colors.outlineVariant,
      backgroundColor: colors.surfaceVariant,
    },
    dentalMidlineUpper: {
      position: 'absolute',
      top: 8,
      bottom: 45,
      left: '50%',
      width: 1,
      borderLeftWidth: 1,
      borderColor: colors.outlineVariant,
      borderStyle: 'dashed',
    },
    dentalMidlineLower: {
      position: 'absolute',
      bottom: 8,
      top: 45,
      left: '50%',
      width: 1,
      borderLeftWidth: 1,
      borderColor: colors.outlineVariant,
      borderStyle: 'dashed',
    },
    quadrantMarker: {
      position: 'absolute',
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    quadrantText: {
      fontSize: 10,
      fontWeight: '800',
      color: colors.primary,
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
      color: colors.onSurface,
    },
    jawCenterSubLabel: {
      fontSize: 10,
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontWeight: '600',
      marginTop: 1,
    },
    jawToothBtn: {
      position: 'absolute',
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.outlineVariant,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ translateX: -16 }, { translateY: -15 }],
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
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
      backgroundColor: colors.surface,
      borderColor: colors.success,
      borderWidth: 2,
    },
    jawToothBtnSelected: {
      borderColor: colors.primary,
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
      backgroundColor: colors.success,
    },
    uneruptedToothContent: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    jawToothMonthText: {
      fontSize: 8.5,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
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
      backgroundColor: colors.surface,
      borderColor: colors.success,
      borderWidth: 2,
    },
    jawLegendDotPending: {
      backgroundColor: colors.surfaceVariant,
      borderColor: colors.outlineVariant,
      borderWidth: 1.5,
    },
    jawLegendText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      fontWeight: '600',
    },
    readOnlyTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 9999,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    readOnlyTagText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
    },
  });
