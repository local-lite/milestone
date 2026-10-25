import { useState } from 'react';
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
import { THEME } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { HeaderBar } from '../../components/HeaderBar';
import { Badge } from '../../components/Badge';
import { LogVisitModal } from '../../components/LogVisitModal';
import { LogSymptomModal } from '../../components/LogSymptomModal';

export default function CareScreen() {
  const {
    activeChild,
    doctorVisits,
    deleteDoctorVisit,
    symptomLogs,
    toggleSymptomResolved,
    can,
    cannot,
    colors,
    isDark,
  } = useApp();

  const [activeSection, setActiveSection] = useState<'visits' | 'symptoms'>('visits');
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [symptomModalOpen, setSymptomModalOpen] = useState(false);

  const handleDeleteVisit = (id: string, reason: string) => {
    Alert.alert('Delete Record', `Delete visit record for "${reason}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDoctorVisit(id) },
    ]);
  };

  const handleCallDoctor = () => {
    if (!activeChild?.pediatricianPhone) {
      Alert.alert('No Contact', 'Please add a doctor phone number in the child profile.');
      return;
    }
    Linking.openURL(`tel:${activeChild.pediatricianPhone}`);
  };

  const handleCallEmergency = () => {
    if (!activeChild?.emergencyContact) {
      Alert.alert('Emergency', 'Calling standard emergency services (911).');
      Linking.openURL('tel:911');
      return;
    }
    const match = activeChild.emergencyContact.match(/[\d\+\(\)\-\s]{7,}/);
    if (match) {
      Linking.openURL(`tel:${match[0].trim()}`);
    } else {
      Linking.openURL('tel:911');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar />

      {!activeChild && (
        <View style={styles.noChildNotice}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.noChildNoticeText}>
            Add a child profile in the header or dashboard to log pediatrician visits and symptom observations.
          </Text>
        </View>
      )}

      {/* Segmented Section Switcher */}
      <View style={[styles.sectionTabWrapper, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <View style={[styles.sectionTabs, { backgroundColor: colors.surfaceSubtle }]}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeSection === 'visits' && [styles.tabBtnActive, { backgroundColor: colors.cardBackground }],
            ]}
            onPress={() => setActiveSection('visits')}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={activeSection === 'visits' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: colors.textSecondary },
                activeSection === 'visits' && [styles.tabBtnTextActive, { color: colors.primary }],
              ]}
            >
              Pediatric Visits ({doctorVisits.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeSection === 'symptoms' && [styles.tabBtnActive, { backgroundColor: colors.cardBackground }],
            ]}
            onPress={() => setActiveSection('symptoms')}
          >
            <Ionicons
              name="pulse-outline"
              size={16}
              color={activeSection === 'symptoms' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabBtnText,
                { color: colors.textSecondary },
                activeSection === 'symptoms' && [styles.tabBtnTextActive, { color: colors.primary }],
              ]}
            >
              Symptom Diary ({symptomLogs.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* Quick Emergency / Pediatrician Contact Card */}
        <View style={styles.emergencyCard}>
          <View style={styles.emergencyTop}>
            <View style={styles.emergencyIconWrap}>
              <Ionicons name="medical" size={20} color={THEME.colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTitle}>Clinical Support & Contacts</Text>
              <Text style={styles.emergencySubtitle}>
                Blood Type: <Text style={{ fontWeight: '700' }}>{activeChild?.bloodType || 'Unknown'}</Text>
                {activeChild?.allergies && activeChild.allergies.length > 0
                  ? ` • ${activeChild.allergies.length} Allergies`
                  : ' • No known allergies'}
              </Text>
            </View>
          </View>

          <View style={styles.callBtnsRow}>
            {activeChild?.pediatricianPhone && (
              <TouchableOpacity
                style={styles.callDocBtn}
                onPress={handleCallDoctor}
                activeOpacity={0.8}
              >
                <Ionicons name="call" size={15} color="#FFFFFF" />
                <Text style={styles.callDocBtnText}>Call Pediatrician</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.callEmgBtn}
              onPress={handleCallEmergency}
              activeOpacity={0.8}
            >
              <Ionicons name="alert-circle" size={15} color="#FFFFFF" />
              <Text style={styles.callEmgBtnText}>Emergency Contact</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ================= DOCTOR VISITS SECTION ================= */}
        {activeSection === 'visits' && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Well-Child & Clinic Visits</Text>
                <Text style={styles.sectionSubtitle}>Doctor instructions & follow-ups</Text>
              </View>
              {can('create', 'visits') ? (
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => setVisitModalOpen(true)}
                >
                  <Ionicons name="add" size={18} color="#FFFFFF" />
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
                <Ionicons name="calendar-outline" size={36} color={THEME.colors.textMuted} />
                <Text style={styles.emptyTitle}>No Visits Recorded</Text>
                <Text style={styles.emptySubtitle}>
                  Keep notes of pediatric checkups, doctor diagnoses, and care plans.
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {doctorVisits.map((visit) => (
                  <View key={visit.id} style={styles.visitCard}>
                    <View style={styles.visitTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.visitReason}>{visit.reason}</Text>
                        <Text style={styles.visitDoctor}>
                          {visit.pediatricianName} • {visit.clinic}
                        </Text>
                      </View>
                      <Badge label={visit.date} variant="neutral" size="sm" />
                    </View>

                    {/* Vitals Recorded */}
                    {(visit.weightKg || visit.heightCm) && (
                      <View style={styles.visitVitalsRow}>
                        {visit.weightKg && (
                          <Text style={styles.vitalBadge}>⚖️ {visit.weightKg} kg</Text>
                        )}
                        {visit.heightCm && (
                          <Text style={styles.vitalBadge}>📏 {visit.heightCm} cm</Text>
                        )}
                      </View>
                    )}

                    {/* Diagnosis */}
                    {visit.diagnosis && (
                      <View style={styles.detailBlock}>
                        <Text style={styles.detailLabel}>Diagnosis / Findings</Text>
                        <Text style={styles.detailText}>{visit.diagnosis}</Text>
                      </View>
                    )}

                    {/* Instructions */}
                    {visit.instructions && (
                      <View style={styles.detailBlock}>
                        <Text style={styles.detailLabel}>{"Doctor's Advice & Instructions"}</Text>
                        <Text style={styles.detailText}>{visit.instructions}</Text>
                      </View>
                    )}

                    {/* Follow Up */}
                    {visit.followUpDate && (
                      <View style={styles.followUpBox}>
                        <Ionicons name="alarm-outline" size={15} color={THEME.colors.primaryDark} />
                        <Text style={styles.followUpText}>
                          Follow-up scheduled: {visit.followUpDate}
                        </Text>
                      </View>
                    )}

                    {can('delete', 'visits') && (
                      <View style={styles.visitFooter}>
                        <TouchableOpacity
                          onPress={() => handleDeleteVisit(visit.id, visit.reason)}
                          style={styles.deleteBtn}
                        >
                          <Ionicons name="trash-outline" size={15} color={THEME.colors.danger} />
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
                <Text style={styles.sectionTitle}>Symptom & Fever Journal</Text>
                <Text style={styles.sectionSubtitle}>Track timeline for pediatrician visits</Text>
              </View>
              {can('create', 'symptoms') ? (
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: THEME.colors.danger }]}
                  onPress={() => setSymptomModalOpen(true)}
                >
                  <Ionicons name="add" size={18} color="#FFFFFF" />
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
                <Ionicons name="pulse-outline" size={36} color={THEME.colors.textMuted} />
                <Text style={styles.emptyTitle}>No Symptoms Logged</Text>
                <Text style={styles.emptySubtitle}>
                  Track fevers, tummy aches, rashes, or reactions when your child feels unwell.
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {symptomLogs.map((log) => {
                  const timeFormatted = new Date(log.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <View key={log.id} style={styles.symptomCard}>
                      <View style={styles.symptomTop}>
                        <View style={styles.symptomHeaderLeft}>
                          <Text style={styles.symptomType}>{log.symptomType}</Text>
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
                              Alert.alert('Read-Only Access', 'You are viewing in read-only mode.');
                              return;
                            }
                            toggleSymptomResolved(log.id);
                          }}
                        >
                          <Ionicons
                            name={log.resolved ? 'checkmark-circle' : 'ellipse-outline'}
                            size={16}
                            color={log.resolved ? THEME.colors.success : THEME.colors.textMuted}
                          />
                          <Text
                            style={[
                              styles.resolveToggleText,
                              log.resolved && { color: THEME.colors.success, fontWeight: '700' },
                            ]}
                          >
                            {log.resolved ? 'Resolved' : 'Active'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Measured Temperature if Fever */}
                      {log.temperatureC ? (
                        <View style={styles.tempBadge}>
                          <Ionicons name="thermometer" size={15} color={THEME.colors.danger} />
                          <Text style={styles.tempText}>
                            {log.temperatureC}°C (
                            {((log.temperatureC * 9) / 5 + 32).toFixed(1)}°F)
                          </Text>
                        </View>
                      ) : null}

                      <Text style={styles.symptomNotes}>{`"${log.notes}"`}</Text>

                      <Text style={styles.symptomTime}>Reported: {timeFormatted}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modals */}
      <LogVisitModal visible={visitModalOpen} onClose={() => setVisitModalOpen(false)} />
      <LogSymptomModal visible={symptomModalOpen} onClose={() => setSymptomModalOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  sectionTabWrapper: {
    backgroundColor: THEME.colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  sectionTabs: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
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
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  emergencyCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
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
    backgroundColor: THEME.colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  emergencySubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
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
    backgroundColor: THEME.colors.primary,
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
  },
  callDocBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  callEmgBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F172A',
    paddingVertical: 10,
    borderRadius: THEME.radii.md,
  },
  callEmgBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: THEME.radii.md,
  },
  addBtnText: {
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
  emptyTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 260,
  },
  cardsList: {
    gap: 12,
  },
  visitCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
  },
  visitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  visitReason: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  visitDoctor: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  visitVitalsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  vitalBadge: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    backgroundColor: THEME.colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.sm,
  },
  detailBlock: {
    marginTop: 8,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  detailText: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textPrimary,
    lineHeight: 19,
    marginTop: 2,
  },
  followUpBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primaryLight,
    padding: 10,
    borderRadius: THEME.radii.md,
    marginTop: 10,
  },
  followUpText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.primaryDark,
  },
  visitFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.divider,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  deleteBtnText: {
    fontSize: 11,
    color: THEME.colors.danger,
    fontWeight: '500',
  },
  symptomCard: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.subtle,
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
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  resolveToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.surfaceSubtle,
  },
  resolveToggleDone: {
    backgroundColor: THEME.colors.successLight,
  },
  resolveToggleText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
  tempBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.dangerLight,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.md,
    marginBottom: 8,
  },
  tempText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.danger,
  },
  symptomNotes: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    lineHeight: 19,
    fontStyle: 'italic',
    marginBottom: 6,
  },
  symptomTime: {
    fontSize: 11,
    color: THEME.colors.textMuted,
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
