import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChildSwitcherModal } from '../components/ChildSwitcherModal';
import { THEME } from '../constants/theme';
import { useApp } from '../context/AppContext';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeChild, activeAge, resetToSampleData, childrenList, googleUser, isGoogleSignedIn, isGoogleLoading, signInWithGoogle, signOutGoogle } = useApp();

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'in'>('cm');
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [doseReminders, setDoseReminders] = useState(true);
  const [milestoneReminders, setMilestoneReminders] = useState(true);


  const handleGoogleSignIn = async () => {
    try {
      const u = await signInWithGoogle();
      if (u) {
        Alert.alert('Signed In', `Welcome, ${u.name}!`);
      }
    } catch (err: any) {
      Alert.alert('Sign In Failed', err?.message || 'Could not sign in with Google. Please try again.');
    }
  };

  const handleGoogleSignOut = () => {
    Alert.alert(
      'Sign Out of Google',
      'Are you sure you want to sign out? Your records will remain saved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOutGoogle();
          },
        },
      ]
    );
  };

  const handleResetDemoData = () => {
    Alert.alert(
      'Restore Demo Dataset',
      'This will reset your data to the sample clinical profile for Liam (14 months), including standard vaccines, vitals, and CDC milestones.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore Demo',
          style: 'destructive',
          onPress: async () => {
            await resetToSampleData();
            Alert.alert('Restored', 'Sample profile for Liam restored successfully.');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }]}>
      {/* Top Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={THEME.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Settings & Preferences</Text>
          <Text style={styles.headerSubtitle}>Database, units & pediatric guidelines</Text>
        </View>
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

        {/* Google Account & Cloud Backup */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account & Cloud Backup</Text>
          {isGoogleSignedIn && googleUser ? (
            <View style={styles.card}>
              <View style={styles.accountRow}>
                {googleUser.picture ? (
                  <Image source={{ uri: googleUser.picture }} style={styles.accountAvatar} />
                ) : (
                  <View style={styles.accountInitialWrap}>
                    <Text style={styles.accountInitialText}>
                      {googleUser.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.accountInfoCol}>
                  <View style={styles.accountNameRow}>
                    <Text style={styles.accountName}>{googleUser.name}</Text>
                    <View style={styles.badgeSuccess}>
                      <Text style={styles.badgeSuccessText}>Connected</Text>
                    </View>
                  </View>
                  <Text style={styles.accountEmail}>{googleUser.email}</Text>
                  <Text style={styles.accountDetails}>Google OAuth 2.0 PKCE • Cloud Backup Enabled</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.actionRow}
                onPress={handleGoogleSignOut}
                activeOpacity={0.7}
              >
                <Ionicons name="log-out-outline" size={20} color={THEME.colors.danger} />
                <View style={styles.actionTextCol}>
                  <Text style={[styles.actionTitle, { color: THEME.colors.danger }]}>Sign Out of Google</Text>
                  <Text style={styles.actionSubtitle}>Disables automatic cloud backups on this device</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={THEME.colors.textMuted} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.guestBanner}>
                <View style={styles.googleIconBadge}>
                  <Ionicons name="logo-google" size={24} color={THEME.colors.primary} />
                </View>
                <View style={styles.guestTextCol}>
                  <Text style={styles.guestTitle}>Sign in with Google</Text>
                  <Text style={styles.guestSubtitle}>
                    Connect your Google account to back up child health profiles to Google Drive.
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.googleLoginBtn}
                onPress={handleGoogleSignIn}
                activeOpacity={0.8}
                disabled={isGoogleLoading}
              >
                {isGoogleLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="logo-google" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.googleLoginBtnText}>Continue with Google</Text>
                  </>
                )}
              </TouchableOpacity>
              <Text style={styles.guestPrivacyNote}>
                🔒 Zero external server tracking. Authentic credentials directly managed with Google PKCE.
              </Text>
            </View>
          )}
        </View>

        {/* Child Profile Quick Card */}
        {activeChild && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active Profile</Text>
            <View style={styles.childCard}>
              <View style={[styles.avatar, { backgroundColor: activeChild.avatarColor || THEME.colors.primary }]}>
                <Text style={styles.avatarText}>{activeChild.name.charAt(0)}</Text>
              </View>
              <View style={styles.childMeta}>
                <Text style={styles.childName}>{activeChild.name}</Text>
                <Text style={styles.childAgeText}>
                  {activeChild.gender === 'boy' ? '👦' : activeChild.gender === 'girl' ? '👧' : '✨'} {activeAge.formatted} • Born {activeChild.birthDate}
                </Text>
                {activeChild.pediatricianName && (
                  <Text style={styles.pediatricianText}>
                    Pediatrician: Dr. {activeChild.pediatricianName}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.manageBtn}
                onPress={() => setIsSwitcherOpen(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.manageBtnText}>Switch</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sectionHint}>
              Managing {childrenList.length} {childrenList.length === 1 ? 'child profile' : 'children profiles'} in family account.
            </Text>
          </View>
        )}

        {/* Units & Measurements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Units & Clinical Measurements</Text>
          <View style={styles.card}>
            {/* Weight Unit */}
            <View style={styles.row}>
              <View style={styles.rowLabelCol}>
                <Ionicons name="scale-outline" size={20} color={THEME.colors.textPrimary} style={styles.rowIcon} />
                <View>
                  <Text style={styles.rowTitle}>Weight Unit</Text>
                  <Text style={styles.rowSubtitle}>Growth vitals & prescription calculations</Text>
                </View>
              </View>
              <View style={styles.segmentedCtrl}>
                <TouchableOpacity
                  style={[styles.segmentBtn, weightUnit === 'kg' && styles.segmentBtnActive]}
                  onPress={() => setWeightUnit('kg')}
                >
                  <Text style={[styles.segmentText, weightUnit === 'kg' && styles.segmentTextActive]}>kg</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.segmentBtn, weightUnit === 'lbs' && styles.segmentBtnActive]}
                  onPress={() => setWeightUnit('lbs')}
                >
                  <Text style={[styles.segmentText, weightUnit === 'lbs' && styles.segmentTextActive]}>lbs</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Height Unit */}
            <View style={styles.row}>
              <View style={styles.rowLabelCol}>
                <Ionicons name="resize-outline" size={20} color={THEME.colors.textPrimary} style={styles.rowIcon} />
                <View>
                  <Text style={styles.rowTitle}>Height / Length Unit</Text>
                  <Text style={styles.rowSubtitle}>Growth charts & milestones</Text>
                </View>
              </View>
              <View style={styles.segmentedCtrl}>
                <TouchableOpacity
                  style={[styles.segmentBtn, heightUnit === 'cm' && styles.segmentBtnActive]}
                  onPress={() => setHeightUnit('cm')}
                >
                  <Text style={[styles.segmentText, heightUnit === 'cm' && styles.segmentTextActive]}>cm</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.segmentBtn, heightUnit === 'in' && styles.segmentBtnActive]}
                  onPress={() => setHeightUnit('in')}
                >
                  <Text style={[styles.segmentText, heightUnit === 'in' && styles.segmentTextActive]}>in</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Temperature Unit */}
            <View style={styles.row}>
              <View style={styles.rowLabelCol}>
                <Ionicons name="thermometer-outline" size={20} color={THEME.colors.textPrimary} style={styles.rowIcon} />
                <View>
                  <Text style={styles.rowTitle}>Temperature Unit</Text>
                  <Text style={styles.rowSubtitle}>Symptom journal & fever tracking</Text>
                </View>
              </View>
              <View style={styles.segmentedCtrl}>
                <TouchableOpacity
                  style={[styles.segmentBtn, tempUnit === 'C' && styles.segmentBtnActive]}
                  onPress={() => setTempUnit('C')}
                >
                  <Text style={[styles.segmentText, tempUnit === 'C' && styles.segmentTextActive]}>°C</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.segmentBtn, tempUnit === 'F' && styles.segmentBtnActive]}
                  onPress={() => setTempUnit('F')}
                >
                  <Text style={[styles.segmentText, tempUnit === 'F' && styles.segmentTextActive]}>°F</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Reminders & Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminders & Alerts</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowLabelCol}>
                <Ionicons name="time-outline" size={20} color={THEME.colors.textPrimary} style={styles.rowIcon} />
                <View>
                  <Text style={styles.rowTitle}>Medication Reminders</Text>
                  <Text style={styles.rowSubtitle}>Daily dose notifications for active prescriptions</Text>
                </View>
              </View>
              <Switch
                value={doseReminders}
                onValueChange={setDoseReminders}
                trackColor={{ false: THEME.colors.border, true: THEME.colors.primary }}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowLabelCol}>
                <Ionicons name="ribbon-outline" size={20} color={THEME.colors.textPrimary} style={styles.rowIcon} />
                <View>
                  <Text style={styles.rowTitle}>Milestone Check-ins</Text>
                  <Text style={styles.rowSubtitle}>Age-tier developmental alerts</Text>
                </View>
              </View>
              <Switch
                value={milestoneReminders}
                onValueChange={setMilestoneReminders}
                trackColor={{ false: THEME.colors.border, true: THEME.colors.primary }}
              />
            </View>
          </View>
        </View>

        {/* Clinical Guidelines Standards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Clinical Catalogs & Standards</Text>
          <View style={styles.card}>
            <View style={styles.standardItem}>
              <View style={styles.standardHeader}>
                <Text style={styles.standardTitle}>CDC & AAP Developmental Surveillance</Text>
                <View style={styles.badgeSuccess}>
                  <Text style={styles.badgeSuccessText}>2024 Revised</Text>
                </View>
              </View>
              <Text style={styles.standardDesc}>
                Includes 11 milestone age tiers (2 months to 5 years) covering motor, cognitive, language, and social domains with red-flag warning indicators.
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.standardItem}>
              <View style={styles.standardHeader}>
                <Text style={styles.standardTitle}>CDC / ACIP Immunization Schedule</Text>
                <View style={styles.badgePrimary}>
                  <Text style={styles.badgePrimaryText}>WHO Compliant</Text>
                </View>
              </View>
              <Text style={styles.standardDesc}>
                Official recommended childhood schedule including HepB, RV, DTaP, Hib, PCV15/20, IPV, MMR, Varicella, HepA, and seasonal Influenza.
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.standardItem}>
              <View style={styles.standardHeader}>
                <Text style={styles.standardTitle}>Primary Dentition Standard</Text>
                <View style={styles.badgeInfo}>
                  <Text style={styles.badgeInfoText}>20 Baby Teeth</Text>
                </View>
              </View>
              <Text style={styles.standardDesc}>
                Interactive eruption tracking based on standard pediatric dentistry chronological eruption windows.
              </Text>
            </View>
          </View>
        </View>

        {/* Local Storage & Engine */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Database & Local Storage</Text>
          <View style={styles.card}>
            <View style={styles.storageInfoRow}>
              <View style={styles.storageIconWrap}>
                <Ionicons name="server-outline" size={24} color={THEME.colors.primary} />
              </View>
              <View style={styles.storageTextCol}>
                <Text style={styles.storageName}>local-lite + expo-sqlite</Text>
                <Text style={styles.storageDetails}>Database: milestone.db (SQLite 3)</Text>
                <Text style={styles.storageDetails}>Mode: localOnly (Zero cloud dependency)</Text>
              </View>
              <View style={styles.badgeActive}>
                <Text style={styles.badgeActiveText}>Active</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.actionRow}
              onPress={handleResetDemoData}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh-circle-outline" size={22} color={THEME.colors.warning} />
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>Restore Demo Dataset</Text>
                <Text style={styles.actionSubtitle}>Reset SQLite database to Liam (14 mo) sample data</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Privacy & Medical Disclaimer */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy & Clinical Disclaimer</Text>
          <View style={styles.disclaimerCard}>
            <View style={styles.privacyRow}>
              <Ionicons name="shield-checkmark" size={18} color={THEME.colors.success} />
              <Text style={styles.privacyTitle}>100% On-Device Medical Privacy</Text>
            </View>
            <Text style={styles.privacyBody}>
              All pediatric records, medications, growth vitals, doctor visits, and photos remain strictly on your device inside SQLite. No data is ever transmitted to external servers without your permission.
            </Text>
            <View style={styles.disclaimerDivider} />
            <Text style={styles.disclaimerNotice}>
              Kinder Health Tracker is intended for personal health record tracking and developmental surveillance. It does not provide medical diagnoses and is not a substitute for clinical advice from a board-certified pediatrician.
            </Text>
          </View>
          <Text style={styles.versionText}>
            Kinder Health Tracker v1.0.0 • Expo SDK 58
          </Text>
        </View>
      </ScrollView>

      {/* Child Switcher Bottom Sheet */}
      <ChildSwitcherModal
        visible={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: {
    padding: 8,
    marginRight: 6,
    borderRadius: THEME.radii.full,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  doneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.full,
  },
  doneBtnText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.primary,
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
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionHint: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 6,
    marginLeft: 4,
  },
  card: {
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
    ...THEME.shadows.subtle,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.cardBackground,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    padding: 14,
    ...THEME.shadows.subtle,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  childMeta: {
    flex: 1,
  },
  childName: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  childAgeText: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  pediatricianText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  manageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    backgroundColor: THEME.colors.primaryLight,
  },
  manageBtnText: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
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
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  rowSubtitle: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },
  segmentedCtrl: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.md,
    padding: 2,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  segmentBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.sm,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    ...THEME.shadows.subtle,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textMuted,
  },
  segmentTextActive: {
    color: THEME.colors.primary,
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
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  standardDesc: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 17,
  },
  badgeSuccess: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  badgeSuccessText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  badgePrimary: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  badgePrimaryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
  },
  badgeInfo: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: THEME.radii.full,
  },
  badgeInfoText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  storageInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  storageIconWrap: {
    width: 42,
    height: 42,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  storageTextCol: {
    flex: 1,
  },
  storageName: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  storageDetails: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  badgeActive: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
  },
  badgeActiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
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
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  actionSubtitle: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
  disclaimerCard: {
    backgroundColor: THEME.colors.surfaceSubtle,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    padding: 16,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  privacyTitle: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  privacyBody: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
  },
  disclaimerDivider: {
    height: 1,
    backgroundColor: THEME.colors.border,
    marginVertical: 10,
  },
  disclaimerNotice: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  versionText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginTop: 14,
    marginBottom: 20,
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
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  accountInitialText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  accountInfoCol: {
    flex: 1,
  },
  accountNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountName: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  accountEmail: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  accountDetails: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  googleIconBadge: {
    width: 46,
    height: 46,
    borderRadius: THEME.radii.md,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  guestTextCol: {
    flex: 1,
  },
  guestTitle: {
    fontSize: THEME.typography.sizes.base,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  guestSubtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  googleLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    marginVertical: 12,
    ...THEME.shadows.subtle,
  },
  googleLoginBtnText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  guestPrivacyNote: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 15,
  },
});