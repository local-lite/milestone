import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AppThemeColors } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { EmptyState } from '../../components/EmptyState';
import { Badge } from '../../components/Badge';
import { LogVisitModal } from '../../components/LogVisitModal';
import { LogSymptomModal } from '../../components/LogSymptomModal';
import { AddDoctorModal } from '../../components/AddDoctorModal';
import type { FamilyDoctor } from '../../types';
import { formatDateTime } from '../../utils/transform';

export default function CareScreen() {
  const {
    activeChild,
    doctorVisits,
    deleteDoctorVisit,
    symptomLogs,
    toggleSymptomResolved,
    doctors,
    primaryDoctor,
    deleteDoctor,
    setPrimaryDoctor,
    can,
    cannot,
    colors,
  } = useApp();

  const styles = useMemo(() => createStyles(colors), [colors]);

  const { section } = useLocalSearchParams<{ section?: string }>();
  const [activeSection, setActiveSection] = useState<
    'visits' | 'symptoms' | 'doctors'
  >('visits');

  useEffect(() => {
    if (section === 'visits' || section === 'symptoms' || section === 'doctors') {
      Promise.resolve().then(() => setActiveSection(section));
    }
  }, [section]);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [symptomModalOpen, setSymptomModalOpen] = useState(false);
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [doctorToEdit, setDoctorToEdit] = useState<FamilyDoctor | null>(null);

  const handleDeleteVisit = (id: string, reason: string) => {
    Alert.alert('Delete Record', `Delete visit record for "${reason}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteDoctorVisit(id),
      },
    ]);
  };

  const handleDeleteDoctor = (id: string, name: string) => {
    Alert.alert(
      'Remove Family Doctor',
      `Remove "${name}" from your family doctors?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => deleteDoctor(id),
        },
      ],
    );
  };

  const handleCallDoctor = (phone?: string) => {
    const targetPhone =
      phone || primaryDoctor?.phone || activeChild?.pediatricianPhone;
    if (!targetPhone) {
      Alert.alert(
        'No Contact',
        'Please add a phone number for the family doctor.',
      );
      return;
    }
    Linking.openURL(`tel:${targetPhone}`);
  };

  const handleEmailDoctor = (email?: string) => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`);
  };

  const handleCallEmergency = () => {
    if (!activeChild?.emergencyContact) {
      Alert.alert('Emergency', 'Calling standard emergency services (911).');
      Linking.openURL('tel:911');
      return;
    }
    const match = activeChild.emergencyContact.match(/[\d+()\-\s]{7,}/);
    if (match) {
      Linking.openURL(`tel:${match[0].trim()}`);
    } else {
      Linking.openURL('tel:911');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />
      {activeChild ? (
        <>
          {/* Segmented Section Switcher */}
          <View
            style={[
              styles.sectionTabWrapper,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.outlineVariant,
              },
            ]}
          >
            <View
              style={[
                styles.sectionTabs,
                { backgroundColor: colors.surfaceVariant },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeSection === 'doctors' && [
                    styles.tabBtnActive,
                    { backgroundColor: colors.surface },
                  ],
                ]}
                onPress={() => setActiveSection('doctors')}
              >
                <Ionicons
                  name="medkit-outline"
                  size={15}
                  color={
                    activeSection === 'doctors'
                      ? colors.primary
                      : colors.onSurfaceVariant
                  }
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: colors.onSurfaceVariant },
                    activeSection === 'doctors' && [
                      styles.tabBtnTextActive,
                      { color: colors.primary },
                    ],
                  ]}
                >
                  Doctors ({doctors.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeSection === 'visits' && [
                    styles.tabBtnActive,
                    { backgroundColor: colors.surface },
                  ],
                ]}
                onPress={() => setActiveSection('visits')}
              >
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={
                    activeSection === 'visits'
                      ? colors.primary
                      : colors.onSurfaceVariant
                  }
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: colors.onSurfaceVariant },
                    activeSection === 'visits' && [
                      styles.tabBtnTextActive,
                      { color: colors.primary },
                    ],
                  ]}
                >
                  Visits ({doctorVisits.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeSection === 'symptoms' && [
                    styles.tabBtnActive,
                    { backgroundColor: colors.surface },
                  ],
                ]}
                onPress={() => setActiveSection('symptoms')}
              >
                <Ionicons
                  name="pulse-outline"
                  size={15}
                  color={
                    activeSection === 'symptoms'
                      ? colors.primary
                      : colors.onSurfaceVariant
                  }
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: colors.onSurfaceVariant },
                    activeSection === 'symptoms' && [
                      styles.tabBtnTextActive,
                      { color: colors.primary },
                    ],
                  ]}
                >
                  Symptoms ({symptomLogs.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Quick Emergency / Pediatrician Contact Card */}
            <View style={styles.emergencyCard}>
              <View style={styles.emergencyTop}>
                <View style={styles.emergencyIconWrap}>
                  <Ionicons name="medical" size={20} color={colors.error} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.emergencyTitle}>
                    Doctor &amp; Emergency Contacts
                  </Text>
                  <Text style={styles.emergencySubtitle}>
                    {primaryDoctor
                      ? `${primaryDoctor.name} • ${primaryDoctor.specialty || 'Family Doctor'}`
                      : `Blood Type: ${activeChild?.bloodType || 'Unknown'}`}
                    {activeChild?.allergies && activeChild.allergies.length > 0
                      ? ` • ${activeChild.allergies.length} Allergies`
                      : ' • No known allergies'}
                  </Text>
                </View>
              </View>

              <View style={styles.callBtnsRow}>
                {(primaryDoctor?.phone || activeChild?.pediatricianPhone) && (
                  <TouchableOpacity
                    style={styles.callDocBtn}
                    onPress={() =>
                      handleCallDoctor(
                        primaryDoctor?.phone || activeChild?.pediatricianPhone,
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={15} color={colors.onPrimary} />
                    <Text style={styles.callDocBtnText}>
                      Call {primaryDoctor?.specialty || 'Doctor'}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.callEmgBtn}
                  onPress={handleCallEmergency}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="alert-circle"
                    size={15}
                    color={colors.onPrimary}
                  />
                  <Text style={styles.callEmgBtnText}>Emergency Contact</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ================= FAMILY DOCTORS SECTION ================= */}
            {activeSection === 'doctors' && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      Family Doctors & Specialists
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                      Household healthcare providers
                    </Text>
                  </View>
                  {can('create', 'doctors') ? (
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => {
                        setDoctorToEdit(null);
                        setDoctorModalOpen(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="add" size={18} color={colors.onPrimary} />
                      <Text style={styles.addBtnText}>Add Doctor</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.readOnlyTag}>
                      <Ionicons name="eye-outline" size={13} color="#7E22CE" />
                      <Text style={styles.readOnlyTagText}>Read-Only</Text>
                    </View>
                  )}
                </View>

                {doctors.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons
                      name="medkit-outline"
                      size={36}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.emptyTitle}>No Family Doctors</Text>
                    <Text style={styles.emptySubtitle}>
                      Add pediatricians, dentists, and family specialists for
                      quick access during visits and emergencies.
                    </Text>
                    {can('create', 'doctors') && (
                      <TouchableOpacity
                        style={[styles.addBtn, { marginTop: 14 }]}
                        onPress={() => {
                          setDoctorToEdit(null);
                          setDoctorModalOpen(true);
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="add"
                          size={18}
                          color={colors.onPrimary}
                        />
                        <Text style={styles.addBtnText}>Add First Doctor</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <View style={styles.cardsList}>
                    {doctors.map((doc) => (
                      <View key={doc.id} style={styles.visitCard}>
                        <View style={styles.visitTop}>
                          <View style={{ flex: 1 }}>
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 8,
                                flexWrap: 'wrap',
                              }}
                            >
                              <Text style={styles.visitReason}>{doc.name}</Text>
                              {doc.isPrimary && (
                                <Badge
                                  label="Primary Doctor"
                                  variant="primary"
                                  size="sm"
                                />
                              )}
                            </View>
                            <Text style={styles.visitDoctor}>
                              {doc.specialty || 'General Practice'}
                              {doc.clinic ? ` • ${doc.clinic}` : ''}
                            </Text>
                          </View>
                        </View>

                        {/* Contact & clinic details */}
                        <View style={styles.doctorDetailsList}>
                          {doc.phone && (
                            <TouchableOpacity
                              style={styles.doctorDetailRow}
                              onPress={() => handleCallDoctor(doc.phone)}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="call-outline"
                                size={15}
                                color={colors.primary}
                              />
                              <Text
                                style={[
                                  styles.doctorDetailText,
                                  { color: colors.primary, fontWeight: '600' },
                                ]}
                              >
                                {doc.phone}
                              </Text>
                            </TouchableOpacity>
                          )}
                          {doc.email && (
                            <TouchableOpacity
                              style={styles.doctorDetailRow}
                              onPress={() => handleEmailDoctor(doc.email)}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="mail-outline"
                                size={15}
                                color={colors.onSurfaceVariant}
                              />
                              <Text style={styles.doctorDetailText}>
                                {doc.email}
                              </Text>
                            </TouchableOpacity>
                          )}
                          {doc.address && (
                            <View style={styles.doctorDetailRow}>
                              <Ionicons
                                name="location-outline"
                                size={15}
                                color={colors.onSurfaceVariant}
                              />
                              <Text style={styles.doctorDetailText}>
                                {doc.address}
                              </Text>
                            </View>
                          )}
                          {doc.notes && (
                            <View style={styles.detailBlock}>
                              <Text style={styles.detailLabel}>
                                Notes & Office Hours
                              </Text>
                              <Text style={styles.detailText}>{doc.notes}</Text>
                            </View>
                          )}
                        </View>

                        {/* Actions row */}
                        <View
                          style={[
                            styles.visitFooter,
                            {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: colors.outlineVariant,
                              paddingTop: 10,
                              marginTop: 8,
                              justifyContent: 'space-between',
                            },
                          ]}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              gap: 8,
                              alignItems: 'center',
                            }}
                          >
                            {doc.phone && (
                              <TouchableOpacity
                                onPress={() => handleCallDoctor(doc.phone)}
                                style={styles.smallCallBtn}
                                activeOpacity={0.8}
                              >
                                <Ionicons
                                  name="call"
                                  size={12}
                                  color={colors.onPrimary}
                                />
                                <Text style={styles.smallCallBtnText}>
                                  Call
                                </Text>
                              </TouchableOpacity>
                            )}
                            {!doc.isPrimary && can('update', 'doctors') && (
                              <TouchableOpacity
                                onPress={() => setPrimaryDoctor(doc.id)}
                                style={styles.smallSecondaryBtn}
                                activeOpacity={0.8}
                              >
                                <Ionicons
                                  name="star-outline"
                                  size={12}
                                  color={colors.onSurface}
                                />
                                <Text style={styles.smallSecondaryBtnText}>
                                  Make Primary
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>

                          <View
                            style={{
                              flexDirection: 'row',
                              gap: 12,
                              alignItems: 'center',
                            }}
                          >
                            {can('update', 'doctors') && (
                              <TouchableOpacity
                                onPress={() => {
                                  setDoctorToEdit(doc);
                                  setDoctorModalOpen(true);
                                }}
                                style={styles.editActionBtn}
                                activeOpacity={0.7}
                              >
                                <Ionicons
                                  name="pencil-outline"
                                  size={14}
                                  color={colors.onSurfaceVariant}
                                />
                                <Text style={styles.editActionBtnText}>
                                  Edit
                                </Text>
                              </TouchableOpacity>
                            )}
                            {can('delete', 'doctors') && (
                              <TouchableOpacity
                                onPress={() =>
                                  handleDeleteDoctor(doc.id, doc.name)
                                }
                                style={styles.deleteBtn}
                                activeOpacity={0.7}
                              >
                                <Ionicons
                                  name="trash-outline"
                                  size={14}
                                  color={colors.error}
                                />
                                <Text style={styles.deleteBtnText}>Remove</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* ================= DOCTOR VISITS SECTION ================= */}
            {activeSection === 'visits' && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      Well-Child & Clinic Visits
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                      Doctor instructions & follow-ups
                    </Text>
                  </View>
                  {can('create', 'visits') ? (
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => setVisitModalOpen(true)}
                    >
                      <Ionicons name="add" size={18} color={colors.onPrimary} />
                      <Text style={styles.addBtnText}>Log Visit</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.readOnlyTag}>
                      <Ionicons name="eye-outline" size={13} color="#7E22CE" />
                      <Text style={styles.readOnlyTagText}>Read-Only</Text>
                    </View>
                  )}
                </View>

                {doctorVisits.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons
                      name="calendar-outline"
                      size={36}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.emptyTitle}>No Visits Recorded</Text>
                    <Text style={styles.emptySubtitle}>
                      Keep notes of pediatric checkups, doctor diagnoses, and
                      care plans.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.cardsList}>
                    {doctorVisits.map((visit) => (
                      <View key={visit.id} style={styles.visitCard}>
                        <View style={styles.visitTop}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.visitReason}>
                              {visit.reason}
                            </Text>
                            <Text style={styles.visitDoctor}>
                              {visit.pediatricianName} • {visit.clinic}
                            </Text>
                          </View>
                          <Badge
                            label={visit.date}
                            variant="neutral"
                            size="sm"
                          />
                        </View>

                        {/* Vitals Recorded */}
                        {(visit.weightKg || visit.heightCm) && (
                          <View style={styles.visitVitalsRow}>
                            {visit.weightKg && (
                              <Text style={styles.vitalBadge}>
                                ⚖️ {visit.weightKg} kg
                              </Text>
                            )}
                            {visit.heightCm && (
                              <Text style={styles.vitalBadge}>
                                📏 {visit.heightCm} cm
                              </Text>
                            )}
                          </View>
                        )}

                        {/* Diagnosis */}
                        {visit.diagnosis && (
                          <View style={styles.detailBlock}>
                            <Text style={styles.detailLabel}>
                              Diagnosis / Findings
                            </Text>
                            <Text style={styles.detailText}>
                              {visit.diagnosis}
                            </Text>
                          </View>
                        )}

                        {/* Instructions */}
                        {visit.instructions && (
                          <View style={styles.detailBlock}>
                            <Text style={styles.detailLabel}>
                              {"Doctor's Advice & Instructions"}
                            </Text>
                            <Text style={styles.detailText}>
                              {visit.instructions}
                            </Text>
                          </View>
                        )}

                        {/* Follow Up */}
                        {visit.followUpDate && (
                          <View style={styles.followUpBox}>
                            <Ionicons
                              name="alarm-outline"
                              size={15}
                              color={colors.primary}
                            />
                            <Text style={styles.followUpText}>
                              Follow-up scheduled: {visit.followUpDate}
                            </Text>
                          </View>
                        )}

                        {can('delete', 'visits') && (
                          <View style={styles.visitFooter}>
                            <TouchableOpacity
                              onPress={() =>
                                handleDeleteVisit(visit.id, visit.reason)
                              }
                              style={styles.deleteBtn}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={15}
                                color={colors.error}
                              />
                              <Text style={styles.deleteBtnText}>Remove</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* ================= SYMPTOMS LOG SECTION ================= */}
            {activeSection === 'symptoms' && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      Symptom & Fever Journal
                    </Text>
                    <Text style={styles.sectionSubtitle}>
                      Track timeline for pediatrician visits
                    </Text>
                  </View>
                  {can('create', 'symptoms') ? (
                    <TouchableOpacity
                      style={[styles.addBtn, { backgroundColor: colors.error }]}
                      onPress={() => setSymptomModalOpen(true)}
                    >
                      <Ionicons name="add" size={18} color={colors.onPrimary} />
                      <Text style={styles.addBtnText}>Log Symptom</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.readOnlyTag}>
                      <Ionicons name="eye-outline" size={13} color="#7E22CE" />
                      <Text style={styles.readOnlyTagText}>Read-Only</Text>
                    </View>
                  )}
                </View>

                {symptomLogs.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons
                      name="pulse-outline"
                      size={36}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.emptyTitle}>No Symptoms Logged</Text>
                    <Text style={styles.emptySubtitle}>
                      Track fevers, tummy aches, rashes, or reactions when your
                      child feels unwell.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.cardsList}>
                    {symptomLogs.map((log) => {
                      const timeFormatted = formatDateTime(log.timestamp, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <View key={log.id} style={styles.symptomCard}>
                          <View style={styles.symptomTop}>
                            <View style={styles.symptomHeaderLeft}>
                              <Text style={styles.symptomType}>
                                {log.symptomType}
                              </Text>
                              <Badge
                                label={log.severity}
                                variant={
                                  log.severity === 'Severe'
                                    ? 'danger'
                                    : log.severity === 'Moderate'
                                      ? 'warning'
                                      : 'neutral'
                                }
                                size="sm"
                              />
                            </View>
                            <TouchableOpacity
                              style={[
                                styles.resolveToggle,
                                log.resolved && styles.resolveToggleDone,
                              ]}
                              onPress={() => {
                                if (cannot('update', 'symptoms')) {
                                  Alert.alert(
                                    'Read-Only Access',
                                    'You are viewing in read-only mode.',
                                  );
                                  return;
                                }
                                toggleSymptomResolved(log.id);
                              }}
                            >
                              <Ionicons
                                name={
                                  log.resolved
                                    ? 'checkmark-circle'
                                    : 'ellipse-outline'
                                }
                                size={16}
                                color={
                                  log.resolved
                                    ? colors.success
                                    : colors.onSurfaceVariant
                                }
                              />
                              <Text
                                style={[
                                  styles.resolveToggleText,
                                  log.resolved && {
                                    color: colors.success,
                                    fontWeight: '700',
                                  },
                                ]}
                              >
                                {log.resolved ? 'Resolved' : 'Active'}
                              </Text>
                            </TouchableOpacity>
                          </View>

                          {/* Measured Temperature if Fever */}
                          {log.temperatureC ? (
                            <View style={styles.tempBadge}>
                              <Ionicons
                                name="thermometer"
                                size={15}
                                color={colors.error}
                              />
                              <Text style={styles.tempText}>
                                {log.temperatureC}°C (
                                {((log.temperatureC * 9) / 5 + 32).toFixed(1)}
                                °F)
                              </Text>
                            </View>
                          ) : null}

                          <Text
                            style={styles.symptomNotes}
                          >{`"${log.notes}"`}</Text>

                          <Text style={styles.symptomTime}>
                            Reported: {timeFormatted}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </>
      ) : (
        <EmptyState
          icon="person-add-outline"
          title="No child selected"
          message="Add or select a child profile to log pediatrician visits and symptom observations."
        />
      )}

      {/* Modals */}
      <LogVisitModal
        visible={visitModalOpen}
        onClose={() => setVisitModalOpen(false)}
      />
      <LogSymptomModal
        visible={symptomModalOpen}
        onClose={() => setSymptomModalOpen(false)}
      />
      <AddDoctorModal
        visible={doctorModalOpen}
        onClose={() => {
          setDoctorModalOpen(false);
          setDoctorToEdit(null);
        }}
        doctorToEdit={doctorToEdit}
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
    sectionTabWrapper: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
      paddingVertical: 10,
      paddingHorizontal: 16,
    },
    sectionTabs: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 10,
      padding: 3,
    },
    tabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 8,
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
    body: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    emergencyCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
      marginBottom: 16,
    },
    emergencyTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 12,
    },
    emergencyIconWrap: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.errorContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emergencyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    emergencySubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    callBtnsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    callDocBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 10,
      borderRadius: 10,
    },
    callDocBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    callEmgBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.surfaceVariant,
      paddingVertical: 10,
      borderRadius: 10,
    },
    callEmgBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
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
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
    },
    addBtnText: {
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
    emptyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
      marginTop: 10,
    },
    emptySubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 4,
      maxWidth: 260,
    },
    cardsList: {
      gap: 12,
    },
    visitCard: {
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
    visitTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 8,
    },
    visitReason: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    visitDoctor: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    visitVitalsRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 10,
    },
    vitalBadge: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    detailBlock: {
      marginTop: 8,
    },
    detailLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.3,
    },
    detailText: {
      fontSize: 13,
      color: colors.onSurface,
      lineHeight: 19,
      marginTop: 2,
    },
    followUpBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.primaryContainer,
      padding: 10,
      borderRadius: 10,
      marginTop: 10,
    },
    followUpText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.primary,
    },
    visitFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginTop: 12,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
    },
    deleteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      padding: 4,
    },
    deleteBtnText: {
      fontSize: 11,
      color: colors.error,
      fontWeight: '500',
    },
    symptomCard: {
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
    symptomTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    symptomHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    symptomType: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    resolveToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 9999,
      backgroundColor: colors.surfaceVariant,
    },
    resolveToggleDone: {
      backgroundColor: colors.successContainer,
    },
    resolveToggleText: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '600',
    },
    tempBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.errorContainer,
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 10,
      marginBottom: 8,
    },
    tempText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.error,
    },
    symptomNotes: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
      lineHeight: 19,
      fontStyle: 'italic',
      marginBottom: 6,
    },
    symptomTime: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.onSurfaceVariant,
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
    doctorDetailsList: {
      marginTop: 8,
      gap: 6,
    },
    doctorDetailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    doctorDetailText: {
      fontSize: 13,
      color: colors.onSurfaceVariant,
    },
    smallCallBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    smallCallBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    smallSecondaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 8,
    },
    smallSecondaryBtnText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurface,
    },
    editActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      padding: 4,
    },
    editActionBtnText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
  });
