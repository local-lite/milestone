import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import { ChildSwitcherModal } from '../components/ChildSwitcherModal';
import { HealthSearchModal } from '../components/HealthSearchModal';
import { InviteFamilyModal } from '../components/InviteFamilyModal';
import { JoinFamilyModal } from '../components/JoinFamilyModal';
import { MedicalReportModal } from '../components/MedicalReportModal';
import { ModalSheet } from '../components/ModalSheet';
import { SeedRecordsModal } from '../components/SeedRecordsModal';
import { SyncStatusCard } from '../components/SyncStatusCard';
import { ThemeModal } from '../components/ThemeModal';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import {
  checkForAppUpdate,
  completeFlexibleUpdate,
  getFlexibleUpdateStatus,
} from '../services/inAppUpdateService';

interface SegmentedUnitRowProps<T extends string> {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (val: T) => void;
  styles: ReturnType<typeof createStyles>;
  colors: AppThemeColors;
}

function SegmentedUnitRow<T extends string>({
  icon,
  title,
  subtitle,
  value,
  options,
  onChange,
  styles,
  colors,
}: SegmentedUnitRowProps<T>) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLabelCol}>
        <Ionicons
          name={icon}
          size={20}
          color={colors.onSurface}
          style={styles.rowIcon}
        />
        <View>
          <Text style={styles.rowTitle}>{title}</Text>
          <Text style={styles.rowSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.segmentedCtrl}>
        {options.map((opt) => {
          const isActive = value === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
              onPress={() => onChange(opt.value)}
            >
              <Text
                style={[
                  styles.segmentText,
                  isActive && styles.segmentTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

interface ReminderAlertRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  enabled: boolean;
  onToggle: (val: boolean) => void;
  isNudging: boolean;
  onNudge: () => void;
  nudgeHint: string;
  styles: ReturnType<typeof createStyles>;
  colors: AppThemeColors;
}

function ReminderAlertRow({
  icon,
  title,
  subtitle,
  enabled,
  onToggle,
  isNudging,
  onNudge,
  nudgeHint,
  styles,
  colors,
}: ReminderAlertRowProps) {
  return (
    <View style={{ paddingVertical: 10 }}>
      <View style={styles.rowTop}>
        <View style={styles.rowLabelCol}>
          <Ionicons
            name={icon}
            size={20}
            color={colors.primary}
            style={styles.rowIcon}
          />
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
              {title}
            </Text>
            <Text
              style={[styles.rowSubtitle, { color: colors.onSurfaceVariant }]}
            >
              {subtitle}
            </Text>
          </View>
        </View>
        <Switch
          value={enabled}
          onValueChange={onToggle}
          trackColor={{ false: colors.outlineVariant, true: colors.primary }}
        />
      </View>

      {enabled && (
        <View style={styles.nudgeActionRow}>
          <TouchableOpacity
            style={[
              styles.nudgeBtn,
              { backgroundColor: colors.primaryContainer },
            ]}
            onPress={onNudge}
            disabled={isNudging}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isNudging ? 'checkmark-circle' : 'notifications'}
              size={14}
              color={colors.primary}
            />
            <Text style={[styles.nudgeBtnText, { color: colors.primary }]}>
              {isNudging ? 'Nudge Sent!' : 'Send Test Nudge'}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.nudgeHint, { color: colors.onSurfaceVariant }]}>
            {nudgeHint}
          </Text>
        </View>
      )}
    </View>
  );
}

const CLINICAL_STANDARDS: {
  title: string;
  badgeText: string;
  badgeType: 'success' | 'primary' | 'info';
  desc: string;
  url?: string;
}[] = [
  {
    title: 'CDC & AAP Child Milestones',
    badgeText: '2024 Revised',
    badgeType: 'success',
    desc: 'Includes 12 milestone age tiers (2 months to 5 years, including 30-month checklist) covering motor, cognitive, language, and social domains with CDC/AAP Act Early red-flag warning indicators.',
  },
  {
    title: 'WHO & CDC Vaccine Schedules',
    badgeText: 'WHO Compliant',
    badgeType: 'primary',
    desc: 'Official recommended childhood and adolescent schedules: BCG, HepB, RV, DTaP, Hib, PCV15/20, IPV, MMR, Varicella, HepA, Influenza, COVID-19, MenACWY, HPV, and Tdap.',
    url: 'https://www.who.int/teams/immunization-vaccines-and-biologicals/policies/who-recommendations-for-routine-immunization---summary-tables',
  },
  {
    title: 'WHO Child Growth Standards',
    badgeText: '0–5 Years',
    badgeType: 'primary',
    desc: 'Global reference benchmarks for child weight, height/length, and head circumference from birth through 5 years.',
    url: 'https://www.who.int/tools/child-growth-standards',
  },
  {
    title: 'Primary Dentition Standard',
    badgeText: '20 Baby Teeth',
    badgeType: 'info',
    desc: 'Interactive eruption tracking based on standard pediatric dentistry chronological eruption windows.',
    url: 'https://www.mouthhealthy.org/all-topics-a-z/eruption-charts',
  },
];

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    activeChild,
    activeAge,
    setActiveChildId,
    clearDemoData,
    can,
    childrenList,
    currentUser,
    isSignedIn,
    signOut,
    deleteAccount,
    isDemoEnabled,
    remoteConfig,
    themeMode,
    colors,
    weightUnit,
    setWeightUnit,
    heightUnit,
    setHeightUnit,
    tempUnit,
    setTempUnit,
    doseReminders,
    setDoseReminders,
    milestoneReminders,
    setMilestoneReminders,
    triggerMedicationNudge,
    triggerMilestoneNudge,
    family,
    familyRole,
    familyMembers,
    pendingMembers,
    pendingFamily,
    removeFamilyMember,
    approveFamilyMember,
    declineFamilyMember,
    isCloudSyncEnabled,
    setCloudSyncEnabled,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isInviteFamilyOpen, setIsInviteFamilyOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isHealthSearchOpen, setIsHealthSearchOpen] = useState(false);
  const [isSeedModalOpen, setIsSeedModalOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [pendingSyncTarget, setPendingSyncTarget] = useState<boolean | null>(
    null,
  );
  const [isJoinFamilyOpen, setIsJoinFamilyOpen] = useState(false);
  const [isNudgingMed, setIsNudgingMed] = useState(false);
  const [isNudgingMilestone, setIsNudgingMilestone] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [flexibleUpdateReady, setFlexibleUpdateReady] = useState(false);

  useEffect(() => {
    getFlexibleUpdateStatus().then((status) => {
      if (status === 'DOWNLOADED') {
        setFlexibleUpdateReady(true);
      }
    });
  }, []);

  const handleCheckForUpdates = async () => {
    setIsCheckingUpdate(true);
    try {
      const res = await checkForAppUpdate({ mode: 'FLEXIBLE', silent: false });
      if (res === 'UPDATE_STARTED') {
        const status = await getFlexibleUpdateStatus();
        if (status === 'DOWNLOADED') setFlexibleUpdateReady(true);
      }
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleTestMedicationNudge = async () => {
    setIsNudgingMed(true);
    try {
      await triggerMedicationNudge();
    } finally {
      setTimeout(() => setIsNudgingMed(false), 800);
    }
  };

  const handleTestMilestoneNudge = async () => {
    setIsNudgingMilestone(true);
    try {
      await triggerMilestoneNudge();
    } finally {
      setTimeout(() => setIsNudgingMilestone(false), 800);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? Records remain in the local database, and the synced copy remains in your cloud account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            try {
              if (router.canDismiss()) {
                router.dismissAll();
              }
            } catch {}
            router.replace('/login');
          },
        },
      ],
    );
  };

  const handleClearDemoData = () => {
    Alert.alert(
      'Clear Demo Data',
      'This permanently deletes all records in the current profile, including any sample data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearDemoData();
              Alert.alert(
                'Data Cleared',
                'All records were removed from this profile.',
              );
            } catch {
              Alert.alert('Unable to Clear Data', 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const handleToggleCloudSync = (enabled: boolean) => {
    if (!currentUser || currentUser.provider === 'demo') {
      Alert.alert(
        'Cloud Sync Unavailable',
        'Sign in with an account to enable automatic cloud sync and family sharing.',
      );
      return;
    }
    setPendingSyncTarget(enabled);
  };

  const confirmCloudSyncToggle = () => {
    if (pendingSyncTarget === null) return;
    const next = pendingSyncTarget;
    setPendingSyncTarget(null);
    void setCloudSyncEnabled(next);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Top Header Bar */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.outlineVariant,
          },
        ]}
      >
        <View style={styles.headerTitleCol}>
          <Text style={[styles.headerTitle, { color: colors.onSurface }]}>
            Settings & Preferences
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.onSurfaceVariant }]}
          >
            Appearance, database, units & guidelines
          </Text>
        </View>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Account & Identity */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}
          >
            Account & Identity
          </Text>
          {isSignedIn && currentUser ? (
            <View style={styles.card}>
              <View style={styles.accountRow}>
                {currentUser.picture ? (
                  <Image
                    source={{ uri: currentUser.picture }}
                    style={styles.accountAvatar}
                  />
                ) : (
                  <View style={styles.accountInitialWrap}>
                    <Text style={styles.accountInitialText}>
                      {currentUser.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.accountInfoCol}>
                  <View style={styles.accountNameRow}>
                    <Text style={styles.accountName} numberOfLines={1}>
                      {currentUser.name}
                    </Text>
                    <View style={[styles.badgeSuccess, { flexShrink: 0 }]}>
                      <Text style={styles.badgeSuccessText}>
                        {currentUser.provider === 'local'
                          ? 'Local Account'
                          : currentUser.provider === 'google'
                            ? 'Google Connected'
                            : 'Demo Account'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.accountEmail}>{currentUser.email}</Text>
                  <Text style={styles.accountDetails}>
                    {currentUser.provider === 'local'
                      ? 'Saved on this device'
                      : currentUser.provider === 'google'
                        ? 'Google Account'
                        : 'Demo Account'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              {currentUser.provider === 'local' && (
                <>
                  <TouchableOpacity
                    style={styles.actionRow}
                    onPress={() => setIsChangePasswordOpen(true)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="key-outline"
                      size={20}
                      color={colors.primary}
                    />
                    <View style={styles.actionTextCol}>
                      <Text style={styles.actionTitle}>Change Password</Text>
                      <Text style={styles.actionSubtitle}>
                        Update your local account password
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                  <View style={styles.divider} />
                </>
              )}

              <TouchableOpacity
                style={styles.actionRow}
                onPress={handleSignOut}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.error}
                />
                <View style={styles.actionTextCol}>
                  <Text style={[styles.actionTitle, { color: colors.error }]}>
                    Sign Out of Account
                  </Text>
                  <Text style={styles.actionSubtitle}>
                    Sign out from this device
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.onSurfaceVariant}
                />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.guestBanner}>
                <View style={styles.googleIconBadge}>
                  <Ionicons
                    name="cloud-done"
                    size={24}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.guestTextCol}>
                  <Text style={styles.guestTitle}>Connect Cloud Account</Text>
                  <Text style={styles.guestSubtitle}>
                    Sign in with Google to sync your pediatric profiles.
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Sync Status (local-lite useSyncStatus / useSyncMetrics) */}
        <SyncStatusCard
          colors={colors}
          userId={isSignedIn ? currentUser?.id : null}
          provider={currentUser?.provider}
          cloudSyncEnabled={isCloudSyncEnabled}
          onToggleCloudSync={handleToggleCloudSync}
        />

        {/* Family & Household */}
        <View style={styles.section}>
          <View style={styles.familyHeaderRow}>
            <Text style={styles.sectionTitle}>Family &amp; Household</Text>
            {family && (
              <View style={styles.familyRoleBadge}>
                <Text style={styles.familyRoleBadgeText}>
                  {familyRole.toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.card, { padding: 16 }]}>
            <View style={styles.familyMainRow}>
              <View style={styles.familyIconBadge}>
                <Ionicons name="people" size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.familyNameHeader}>
                  {family?.name ||
                    (currentUser?.name
                      ? `${currentUser.name}'s Family`
                      : 'My Family')}
                </Text>
                {isCloudSyncEnabled ? (
                  <Text style={styles.familyCodeSubtitle}>
                    Invite Code:{' '}
                    <Text style={{ fontWeight: '700', color: colors.primary }}>
                      {family?.inviteCode || 'Syncing...'}
                    </Text>
                  </Text>
                ) : (
                  <Text style={styles.familyCodeSubtitle}>
                    Local Household • Cloud sharing disabled
                  </Text>
                )}
              </View>
            </View>

            {/* Quick Actions Row (Cloud Sharing) */}
            {isCloudSyncEnabled && remoteConfig.familySharingEnabled && (
              <View style={styles.familyActionsRow}>
                <TouchableOpacity
                  style={styles.familyInviteBtn}
                  onPress={() => setIsInviteFamilyOpen(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="person-add"
                    size={16}
                    color={colors.onPrimary}
                  />
                  <Text style={styles.familyInviteBtnText}>Invite Member</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.familyJoinBtn}
                  onPress={() => setIsJoinFamilyOpen(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="enter-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.familyJoinBtnText}>Join Family</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Pending Join Request Banner (User requested to join another family) */}
            {isCloudSyncEnabled && pendingFamily && (
              <View
                style={[
                  styles.pendingBanner,
                  {
                    backgroundColor: colors.surfaceVariant,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Ionicons name="time" size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.pendingBannerTitle,
                      { color: colors.onSurface },
                    ]}
                  >
                    Join Request Pending
                  </Text>
                  <Text
                    style={[
                      styles.pendingBannerText,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    Waiting for approval from the owner of{' '}
                    <Text
                      style={{ fontWeight: '700', color: colors.onSurface }}
                    >
                      {pendingFamily.name}
                    </Text>
                    . Shared child records will sync as soon as approved.
                  </Text>
                </View>
              </View>
            )}

            {/* Children in Family (Selectable to switch active child) */}
            <View style={styles.familyMembersList}>
              <View style={styles.membersHeaderRow}>
                <Text style={styles.membersListHeader}>
                  CHILDREN ({childrenList.length})
                </Text>
                <TouchableOpacity
                  style={styles.manageChildrenBtn}
                  onPress={() => setIsSwitcherOpen(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="swap-horizontal"
                    size={13}
                    color={colors.primary}
                  />
                  <Text style={styles.manageChildrenBtnText}>
                    Switch / Manage
                  </Text>
                </TouchableOpacity>
              </View>

              {childrenList.length > 0 ? (
                childrenList.map((child) => {
                  const isActive = child.id === activeChild?.id;
                  return (
                    <TouchableOpacity
                      key={child.id}
                      style={[
                        styles.memberRow,
                        styles.childSelectableRow,
                        isActive && styles.childActiveRow,
                      ]}
                      onPress={() => setActiveChildId(child.id)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.memberAvatar,
                          {
                            backgroundColor:
                              child.avatarColor || colors.primary,
                          },
                        ]}
                      >
                        <Text style={styles.memberAvatarText}>
                          {child.name
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase() ||
                            (child.name || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                          }}
                        >
                          <Text
                            style={[
                              styles.memberDisplayName,
                              isActive && {
                                color: colors.primary,
                                fontWeight: '700',
                              },
                            ]}
                          >
                            {child.gender === 'boy'
                              ? '👦'
                              : child.gender === 'girl'
                                ? '👧'
                                : '✨'}{' '}
                            {child.name}
                          </Text>
                          {isActive && (
                            <View style={styles.activeTagBadge}>
                              <Text style={styles.activeTagText}>Active</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.memberRoleText}>
                          {isActive
                            ? `${activeAge.formatted} • Born ${child.birthDate}`
                            : `Born ${child.birthDate} • Tap to switch`}
                        </Text>
                      </View>
                      <View style={styles.childSelectionIndicator}>
                        {isActive ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={colors.primary}
                          />
                        ) : (
                          <Ionicons
                            name="ellipse-outline"
                            size={20}
                            color={colors.outlineVariant}
                          />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <TouchableOpacity
                  style={styles.noChildrenRow}
                  onPress={() => setIsSwitcherOpen(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.noChildrenTitle}>
                      No child profiles yet
                    </Text>
                    <Text style={styles.noChildrenSubtitle}>
                      Tap to add your child to this family
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.onSurfaceVariant}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Pending Join Requests (Owner only) */}
            {isCloudSyncEnabled &&
              familyRole === 'owner' &&
              pendingMembers &&
              pendingMembers.length > 0 && (
                <View
                  style={[
                    styles.familyMembersList,
                    {
                      marginTop: 12,
                      backgroundColor: colors.surfaceVariant,
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 8,
                    }}
                  >
                    <Ionicons
                      name="person-add"
                      size={16}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.membersListHeader,
                        { marginBottom: 0, color: colors.primary },
                      ]}
                    >
                      PENDING APPROVALS ({pendingMembers.length})
                    </Text>
                  </View>
                  {pendingMembers.map((member) => (
                    <View
                      key={member.userId}
                      style={[
                        styles.memberRow,
                        {
                          borderBottomWidth: 1,
                          borderBottomColor: colors.outlineVariant,
                          paddingBottom: 8,
                          marginBottom: 4,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.memberAvatar,
                          { backgroundColor: colors.secondaryContainer },
                        ]}
                      >
                        <Text
                          style={[
                            styles.memberAvatarText,
                            { color: colors.onSecondaryContainer },
                          ]}
                        >
                          {member.displayName
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase() ||
                            (member.displayName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.memberDisplayName}>
                          {member.displayName}
                        </Text>
                        <Text style={styles.memberRoleText}>
                          Requested role:{' '}
                          {member.role === 'parent'
                            ? '🛡️ Parent'
                            : member.role === 'caregiver'
                              ? '🩺 Caregiver'
                              : '👶 Kid'}
                        </Text>
                      </View>
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: 8,
                          alignItems: 'center',
                        }}
                      >
                        <TouchableOpacity
                          onPress={async () => {
                            const ok = await approveFamilyMember(member.userId);
                            if (ok) {
                              Alert.alert(
                                'Approved',
                                `${member.displayName} has joined your family!`,
                              );
                            }
                          }}
                          style={[
                            styles.actionBtnApprove,
                            { backgroundColor: colors.primary },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Approve ${member.displayName}`}
                        >
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={colors.onPrimary}
                          />
                          <Text
                            style={[
                              styles.actionBtnText,
                              { color: colors.onPrimary },
                            ]}
                          >
                            Approve
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            Alert.alert(
                              'Decline Request',
                              `Decline the request from ${member.displayName}?`,
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Decline',
                                  style: 'destructive',
                                  onPress: async () => {
                                    await declineFamilyMember(member.userId);
                                  },
                                },
                              ],
                            );
                          }}
                          style={[
                            styles.actionBtnDecline,
                            { borderColor: colors.error },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Decline ${member.displayName}`}
                        >
                          <Ionicons
                            name="close"
                            size={16}
                            color={colors.error}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}

            {/* Parents & Guardians / Adult Members */}
            {familyMembers.length > 0 && (
              <View style={[styles.familyMembersList, { marginTop: 12 }]}>
                <Text style={styles.membersListHeader}>
                  PARENTS &amp; CAREGIVERS ({familyMembers.length})
                </Text>
                {familyMembers.map((member) => {
                  const memberFullName =
                    member.isSelf && currentUser?.name
                      ? currentUser.name
                      : member.displayName;
                  return (
                    <View key={member.userId} style={styles.memberRow}>
                      <View style={styles.memberAvatar}>
                        <Text style={styles.memberAvatarText}>
                          {memberFullName
                            .split(' ')
                            .map((p) => p[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase() ||
                            (memberFullName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.memberDisplayName}>
                          {memberFullName}{' '}
                          {member.isSelf && (
                            <Text style={{ color: colors.primary }}>
                              {' '}
                              (You)
                            </Text>
                          )}
                        </Text>
                        <Text style={styles.memberRoleText}>
                          {member.role === 'owner'
                            ? '👑 Family Owner'
                            : member.role === 'parent'
                              ? '🛡️ Parent'
                              : member.role === 'caregiver'
                                ? '🩺 Caregiver'
                                : '👶 Kid'}
                        </Text>
                      </View>
                      {isCloudSyncEnabled &&
                        familyRole === 'owner' &&
                        !member.isSelf && (
                          <TouchableOpacity
                            onPress={() => {
                              Alert.alert(
                                'Remove Member',
                                `Are you sure you want to remove ${member.displayName} from this family? They will lose access to shared child records.`,
                                [
                                  { text: 'Cancel', style: 'cancel' },
                                  {
                                    text: 'Remove',
                                    style: 'destructive',
                                    onPress: () =>
                                      removeFamilyMember(member.userId),
                                  },
                                ],
                              );
                            }}
                            style={styles.removeMemberBtn}
                          >
                            <Ionicons
                              name="trash-outline"
                              size={16}
                              color={colors.error}
                            />
                          </TouchableOpacity>
                        )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>

        {/* Generate Full Medical Report PDF */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Medical Reports &amp; Records</Text>
          <TouchableOpacity
            style={[
              styles.reportActionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
                marginBottom: 10,
              },
            ]}
            onPress={() => setIsHealthSearchOpen(true)}
            activeOpacity={0.75}
          >
            <View
              style={[
                styles.reportIconBox,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Ionicons name="search" size={22} color={colors.primary} />
            </View>
            <View style={styles.reportTextCol}>
              <Text style={[styles.reportTitle, { color: colors.onSurface }]}>
                Search Health Records
              </Text>
              <Text
                style={[
                  styles.reportSubtitle,
                  { color: colors.onSurfaceVariant },
                ]}
              >
                Instant offline search across visits, symptoms &amp; medications
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.reportActionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
            onPress={() => setIsReportModalOpen(true)}
            activeOpacity={0.75}
          >
            <View
              style={[
                styles.reportIconBox,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Ionicons name="document-text" size={22} color={colors.primary} />
            </View>
            <View style={styles.reportTextCol}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Text style={[styles.reportTitle, { color: colors.onSurface }]}>
                  Export Medical Record (PDF)
                </Text>
              </View>
              <Text
                style={[
                  styles.reportSubtitle,
                  { color: colors.onSurfaceVariant },
                ]}
              >
                {activeChild
                  ? `Doctor-ready health summary for ${activeChild.name} with growth, vaccines, medicines & milestones`
                  : 'Create a doctor-ready summary with growth, vaccines, medicines & milestones'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>

        {/* Appearance & Theme Mode (Opens Modal) */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}
          >
            Application Settings
          </Text>
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.row}
              onPress={() => setIsThemeModalOpen(true)}
              activeOpacity={0.7}
            >
              <View style={styles.rowLabelCol}>
                <Ionicons
                  name={
                    themeMode === 'dark'
                      ? 'moon'
                      : themeMode === 'light'
                        ? 'sunny'
                        : 'phone-portrait-outline'
                  }
                  size={20}
                  color={colors.primary}
                  style={styles.rowIcon}
                />
                <View>
                  <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                    Interface Theme
                  </Text>
                  <Text
                    style={[
                      styles.rowSubtitle,
                      { color: colors.onSurfaceVariant },
                    ]}
                  >
                    {themeMode === 'device'
                      ? 'System Mode (Match phone)'
                      : themeMode === 'dark'
                        ? 'Dark Mode (Always dark)'
                        : 'Light Mode (Always light)'}
                  </Text>
                </View>
              </View>
              <View style={styles.themeSelectorSummaryRow}>
                <Text
                  style={[
                    styles.themeSelectorSummaryText,
                    { color: colors.primary },
                  ]}
                >
                  {themeMode === 'device'
                    ? 'System'
                    : themeMode === 'dark'
                      ? 'Dark'
                      : 'Light'}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.onSurfaceVariant}
                />
              </View>
            </TouchableOpacity>

            {Platform.OS === 'android' && (
              <>
                <View style={styles.divider} />

                {/* In-App Updates via Google Play Core */}
                <TouchableOpacity
                  style={styles.row}
                  onPress={
                    flexibleUpdateReady
                      ? completeFlexibleUpdate
                      : handleCheckForUpdates
                  }
                  disabled={isCheckingUpdate}
                  activeOpacity={0.7}
                >
                  <View style={styles.rowLabelCol}>
                    <Ionicons
                      name={
                        flexibleUpdateReady
                          ? 'cloud-done-outline'
                          : 'cloud-download-outline'
                      }
                      size={20}
                      color={
                        flexibleUpdateReady ? colors.success : colors.primary
                      }
                      style={styles.rowIcon}
                    />
                    <View>
                      <Text
                        style={[styles.rowTitle, { color: colors.onSurface }]}
                      >
                        {flexibleUpdateReady
                          ? 'Update Ready to Install'
                          : 'App Updates'}
                      </Text>
                      <Text
                        style={[
                          styles.rowSubtitle,
                          { color: colors.onSurfaceVariant },
                        ]}
                      >
                        {flexibleUpdateReady
                          ? 'Tap to restart and apply the downloaded update'
                          : `Milestone v${Constants.expoConfig?.version || '1.0.10'}`}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.themeSelectorSummaryRow}>
                    {isCheckingUpdate ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : flexibleUpdateReady ? (
                      <View
                        style={[
                          styles.badgeSuccess,
                          {
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 6,
                          },
                        ]}
                      >
                        <Text style={styles.badgeSuccessText}>Restart</Text>
                      </View>
                    ) : (
                      <>
                        <Text
                          style={[
                            styles.themeSelectorSummaryText,
                            { color: colors.primary },
                          ]}
                        >
                          Check
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={18}
                          color={colors.onSurfaceVariant}
                        />
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Units & Measurements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Measurement Units</Text>
          <View style={styles.card}>
            <SegmentedUnitRow
              icon="scale-outline"
              title="Weight Unit"
              subtitle="Growth vitals & prescription calculations"
              value={weightUnit}
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lbs', label: 'lbs' },
              ]}
              onChange={setWeightUnit}
              styles={styles}
              colors={colors}
            />

            <View style={styles.divider} />

            <SegmentedUnitRow
              icon="resize-outline"
              title="Height / Length Unit"
              subtitle="Growth charts & milestones"
              value={heightUnit}
              options={[
                { value: 'cm', label: 'cm' },
                { value: 'in', label: 'in' },
              ]}
              onChange={setHeightUnit}
              styles={styles}
              colors={colors}
            />

            <View style={styles.divider} />

            <SegmentedUnitRow
              icon="thermometer-outline"
              title="Temperature Unit"
              subtitle="Symptom journal & fever tracking"
              value={tempUnit}
              options={[
                { value: 'C', label: '°C' },
                { value: 'F', label: '°F' },
              ]}
              onChange={setTempUnit}
              styles={styles}
              colors={colors}
            />
          </View>
        </View>

        {/* Reminders & Notifications */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}
          >
            Reminders & Alerts (Local Notifications)
          </Text>
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <ReminderAlertRow
              icon="time-outline"
              title="Medication Reminders"
              subtitle={
                doseReminders
                  ? 'Active • Daily dose alerts scheduled for 9:00 AM'
                  : 'Daily dose notifications for active prescriptions'
              }
              enabled={doseReminders}
              onToggle={(val) => {
                void setDoseReminders(val);
              }}
              isNudging={isNudgingMed}
              onNudge={handleTestMedicationNudge}
              nudgeHint="Nudges you to verify active doses in Health tab"
              styles={styles}
              colors={colors}
            />

            <View style={styles.divider} />

            <ReminderAlertRow
              icon="ribbon-outline"
              title="Milestone Check-ins"
              subtitle={
                milestoneReminders
                  ? `Active • Weekly CDC surveillance alerts for ${activeChild?.name || 'child'}`
                  : 'Age-tier developmental milestone checks'
              }
              enabled={milestoneReminders}
              onToggle={(val) => {
                void setMilestoneReminders(val);
              }}
              isNudging={isNudgingMilestone}
              onNudge={handleTestMilestoneNudge}
              nudgeHint="Nudges you to review age-tier milestone progress"
              styles={styles}
              colors={colors}
            />
          </View>
        </View>

        {/* Data & Account Management */}
        {((activeChild && can('update', 'children')) ||
          (isDemoEnabled && currentUser?.provider === 'demo') ||
          (isSignedIn && currentUser?.provider !== 'demo')) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Data &amp; Account</Text>
            <View style={styles.card}>
              {activeChild && can('update', 'children') && (
                <>
                  <TouchableOpacity
                    style={styles.actionRow}
                    onPress={() => setIsSeedModalOpen(true)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="sparkles-outline"
                      size={22}
                      color={colors.primary}
                    />
                    <View style={styles.actionTextCol}>
                      <Text style={styles.actionTitle}>
                        Seed Records by Date of Birth
                      </Text>
                      <Text style={styles.actionSubtitle}>
                        Auto-complete expected milestones, vaccines &amp; teeth
                        for {activeChild.name} ({activeAge.formatted})
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                  {((isDemoEnabled && currentUser?.provider === 'demo') ||
                    (isSignedIn && currentUser?.provider !== 'demo')) && (
                    <View style={styles.divider} />
                  )}
                </>
              )}

              {isDemoEnabled && currentUser?.provider === 'demo' && (
                <TouchableOpacity
                  style={styles.actionRow}
                  onPress={handleClearDemoData}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="trash-outline"
                    size={22}
                    color={colors.error}
                  />
                  <View style={styles.actionTextCol}>
                    <Text style={styles.actionTitle}>Clear Demo Data</Text>
                    <Text style={styles.actionSubtitle}>
                      Delete all records from this local profile
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.onSurfaceVariant}
                  />
                </TouchableOpacity>
              )}

              {isSignedIn && currentUser?.provider !== 'demo' && (
                <TouchableOpacity
                  style={styles.actionRow}
                  onPress={() => {
                    Alert.alert(
                      'Delete Account',
                      'This permanently deletes your account, child profiles, health records, and any synced cloud data. This cannot be undone.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete Account',
                          style: 'destructive',
                          onPress: async () => {
                            try {
                              await deleteAccount();
                              router.replace('/login');
                            } catch {
                              Alert.alert(
                                'Could Not Delete Account',
                                'Please try again.',
                              );
                            }
                          },
                        },
                      ],
                    );
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="person-remove-outline"
                    size={22}
                    color={colors.error}
                  />
                  <View style={styles.actionTextCol}>
                    <Text style={[styles.actionTitle, { color: colors.error }]}>
                      Delete Account
                    </Text>
                    <Text style={styles.actionSubtitle}>
                      Permanently remove your account and all saved data
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.onSurfaceVariant}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => setIsAboutOpen(true)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="information-circle-outline"
                size={22}
                color={colors.primary}
              />
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>About Milestone</Text>
                <Text style={styles.actionSubtitle}>
                  Health references, privacy &amp; health note
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Child Switcher Bottom Sheet */}
      <ChildSwitcherModal
        visible={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />

      <SeedRecordsModal
        visible={isSeedModalOpen}
        child={activeChild}
        onClose={() => setIsSeedModalOpen(false)}
      />

      {/* Theme Picker Modal */}
      <ThemeModal
        visible={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
      />

      {/* About Modal (Health References & Privacy) */}
      <ModalSheet
        visible={isAboutOpen}
        title="About Milestone"
        subtitle="Health references, privacy & health note"
        onClose={() => setIsAboutOpen(false)}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Health References</Text>
          <View style={styles.card}>
            {CLINICAL_STANDARDS.map((standard, index) => {
              const badgeStyle =
                standard.badgeType === 'success'
                  ? styles.badgeSuccess
                  : standard.badgeType === 'primary'
                    ? styles.badgePrimary
                    : styles.badgeInfo;
              const badgeTextStyle =
                standard.badgeType === 'success'
                  ? styles.badgeSuccessText
                  : standard.badgeType === 'primary'
                    ? styles.badgePrimaryText
                    : styles.badgeInfoText;

              return (
                <View key={standard.title}>
                  {index > 0 && <View style={styles.divider} />}
                  <View style={styles.standardItem}>
                    <View style={styles.standardHeader}>
                      <Text style={styles.standardTitle}>{standard.title}</Text>
                      <View style={badgeStyle}>
                        <Text style={badgeTextStyle}>{standard.badgeText}</Text>
                      </View>
                    </View>
                    <Text style={styles.standardDesc}>{standard.desc}</Text>
                    {standard.url && (
                      <TouchableOpacity
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          marginTop: 6,
                        }}
                        onPress={() => void Linking.openURL(standard.url!)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '600',
                            color: colors.primary,
                          }}
                        >
                          View official source
                        </Text>
                        <Ionicons
                          name="open-outline"
                          size={13}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy &amp; Health Note</Text>
          <View style={styles.disclaimerCard}>
            <View style={styles.privacyRow}>
              <Ionicons
                name="shield-checkmark"
                size={18}
                color={colors.success}
              />
              <Text style={styles.privacyTitle}>
                Local Storage &amp; Cloud Sync
              </Text>
            </View>
            <Text style={styles.privacyBody}>
              {isCloudSyncEnabled
                ? 'Records are stored in SQLite on this device and synced automatically to your Convex account.'
                : 'Records are stored in SQLite on this device. Automatic Convex sync is off for this account.'}
            </Text>
            <View style={styles.disclaimerDivider} />
            <Text style={styles.disclaimerNotice}>
              Milestone Health Tracker is intended for personal health record
              tracking and developmental surveillance. It does not provide
              medical diagnoses and is not a substitute for clinical advice from
              a board-certified pediatrician.
            </Text>
            {remoteConfig.privacyPolicyUrl && (
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  marginTop: 10,
                }}
                onPress={() =>
                  void Linking.openURL(remoteConfig.privacyPolicyUrl!)
                }
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: colors.primary,
                  }}
                >
                  View Privacy Policy
                </Text>
                <Ionicons
                  name="open-outline"
                  size={14}
                  color={colors.primary}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ModalSheet>

      {/* Cloud Sync Confirmation & Disclaimer Modal */}
      <ModalSheet
        visible={pendingSyncTarget !== null}
        title={
          pendingSyncTarget ? 'Turn On Cloud Sync?' : 'Turn Off Cloud Sync?'
        }
        subtitle={
          pendingSyncTarget
            ? 'Sync across your family’s devices'
            : 'Keep everything strictly on this device'
        }
        onClose={() => setPendingSyncTarget(null)}
        onSave={confirmCloudSyncToggle}
        saveLabel={
          pendingSyncTarget ? 'Turn On Cloud Sync' : 'Turn Off Cloud Sync'
        }
        saveIcon={
          pendingSyncTarget ? 'cloud-upload-outline' : 'cloud-offline-outline'
        }
      >
        <View style={{ gap: 12 }}>
          {pendingSyncTarget ? (
            <>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Ionicons
                  name="cloud-done-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: colors.onSurface,
                    lineHeight: 20,
                  }}
                >
                  Your child profiles, growth logs, vaccines, milestones,
                  medicines, and visit notes will sync securely to your cloud
                  account.
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Ionicons
                  name="people-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: colors.onSurface,
                    lineHeight: 20,
                  }}
                >
                  Family sharing will be unlocked so you can invite co-parents
                  or caregivers using a family code.
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: colors.onSurface,
                    lineHeight: 20,
                  }}
                >
                  Everything still works offline first — changes save on this
                  phone immediately and sync when online. You can turn this off
                  anytime.
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: colors.onSurface,
                    lineHeight: 20,
                  }}
                >
                  Nothing will be deleted. All of your child profiles and health
                  notes stay safely saved on this device.
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={20}
                  color={colors.onSurfaceVariant}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: colors.onSurface,
                    lineHeight: 20,
                  }}
                >
                  Automatic syncing and family sharing will pause until you turn
                  Cloud Sync back on.
                </Text>
              </View>
            </>
          )}
        </View>
      </ModalSheet>

      {/* Full-Text Health Search Modal (local-lite FTS5) */}
      <HealthSearchModal
        visible={isHealthSearchOpen}
        colors={colors}
        userId={isSignedIn ? currentUser?.id : null}
        provider={currentUser?.provider}
        onClose={() => setIsHealthSearchOpen(false)}
      />

      {/* Pediatric Medical Report PDF Modal */}
      <MedicalReportModal
        visible={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />

      {/* Family Sharing Modals */}
      {isCloudSyncEnabled && remoteConfig.familySharingEnabled && (
        <>
          <InviteFamilyModal
            visible={isInviteFamilyOpen}
            onClose={() => setIsInviteFamilyOpen(false)}
          />

          <JoinFamilyModal
            visible={isJoinFamilyOpen}
            onClose={() => setIsJoinFamilyOpen(false)}
          />
          {currentUser?.provider === 'local' && (
            <ChangePasswordModal
              visible={isChangePasswordOpen}
              userId={currentUser.id}
              colors={colors}
              onClose={() => setIsChangePasswordOpen(false)}
            />
          )}
        </>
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
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.outlineVariant,
    },
    backBtn: {
      padding: 8,
      marginRight: 6,
      borderRadius: 9999,
    },
    headerTitleCol: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onSurface,
    },
    headerSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    content: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    section: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 8,
      marginLeft: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      paddingHorizontal: 16,
      paddingVertical: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
    },
    rowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    nudgeActionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
      paddingLeft: 32,
      gap: 10,
    },
    nudgeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 9999,
    },
    nudgeBtnText: {
      fontSize: 11,
      fontWeight: '700',
    },
    nudgeHint: {
      fontSize: 11,
      flex: 1,
    },
    rowLabelCol: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      paddingRight: 12,
    },
    rowIcon: {
      marginRight: 12,
    },
    rowTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurface,
    },
    rowSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    divider: {
      height: 1,
      backgroundColor: colors.outlineVariant,
    },
    themeSelectorSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    themeSelectorSummaryText: {
      fontSize: 13,
      fontWeight: '600',
    },
    segmentedCtrl: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: 2,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    segmentBtn: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    segmentText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    segmentTextActive: {
      color: colors.primary,
    },
    standardItem: {
      paddingVertical: 12,
    },
    standardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    standardTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
      flex: 1,
      paddingRight: 8,
    },
    standardDesc: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      lineHeight: 17,
    },
    badgeSuccess: {
      backgroundColor: colors.successContainer,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 9999,
    },
    badgeSuccessText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onSuccessContainer,
    },
    badgePrimary: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 9999,
    },
    badgePrimaryText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onPrimaryContainer,
    },
    badgeInfo: {
      backgroundColor: colors.warningContainer,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 9999,
    },
    badgeInfoText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onWarningContainer,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      gap: 10,
    },
    actionTextCol: {
      flex: 1,
    },
    actionTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.onSurface,
    },
    actionSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    disclaimerCard: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      padding: 16,
    },
    privacyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 6,
    },
    privacyTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
    },
    privacyBody: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      lineHeight: 18,
    },
    disclaimerDivider: {
      height: 1,
      backgroundColor: colors.outlineVariant,
      marginVertical: 10,
    },
    disclaimerNotice: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      lineHeight: 16,
      fontStyle: 'italic',
    },
    accountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
    },
    accountAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      marginRight: 12,
    },
    accountInitialWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    accountInitialText: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    accountInfoCol: {
      flex: 1,
    },
    accountNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    accountName: {
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
    },
    accountEmail: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    accountDetails: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    guestBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
    },
    googleIconBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.primaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    guestTextCol: {
      flex: 1,
    },
    guestTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onSurface,
    },
    guestSubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
      lineHeight: 16,
    },
    reportActionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 10,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
    },
    reportIconBox: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    reportTextCol: {
      flex: 1,
      paddingRight: 8,
    },
    reportTitle: {
      fontSize: 13,
      fontWeight: '700',
    },
    reportSubtitle: {
      fontSize: 11,
      lineHeight: 15,
      marginTop: 2,
    },
    familyHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    familyRoleBadge: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    familyRoleBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.primary,
      letterSpacing: 0.5,
    },
    familyMainRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 16,
    },
    familyIconBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
    },
    familyNameHeader: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.onSurface,
    },
    familyCodeSubtitle: {
      fontSize: 12,
      color: colors.onSurfaceVariant,
      marginTop: 2,
    },
    familyActionsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 16,
    },
    familyInviteBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 10,
      borderRadius: 10,
    },
    familyInviteBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    familyJoinBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.surfaceVariant,
      paddingVertical: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    familyJoinBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onSurface,
    },
    familyMembersList: {
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      paddingTop: 12,
    },
    membersListHeader: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onSurfaceVariant,
      letterSpacing: 0.5,
    },
    membersHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    manageChildrenBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
    },
    manageChildrenBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary,
    },
    childSelectableRow: {
      borderRadius: 12,
      paddingHorizontal: 8,
      marginHorizontal: -8,
    },
    childActiveRow: {
      backgroundColor: colors.surfaceVariant,
    },
    activeTagBadge: {
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 4,
    },
    activeTagText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.onPrimaryContainer,
    },
    childSelectionIndicator: {
      paddingLeft: 4,
    },
    noChildrenRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 10,
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderStyle: 'dashed',
    },
    noChildrenTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.onSurface,
    },
    noChildrenSubtitle: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      gap: 10,
    },
    memberAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    memberAvatarText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    memberDisplayName: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.onSurface,
    },
    memberRoleText: {
      fontSize: 11,
      color: colors.onSurfaceVariant,
      marginTop: 1,
    },
    removeMemberBtn: {
      padding: 6,
    },
    pendingBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      marginTop: 12,
    },
    pendingBannerTitle: {
      fontSize: 13,
      fontWeight: '700',
    },
    pendingBannerText: {
      fontSize: 12,
      lineHeight: 16,
      marginTop: 2,
    },
    actionBtnApprove: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    actionBtnDecline: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
    },
    actionBtnText: {
      fontSize: 11,
      fontWeight: '700',
    },
  });
