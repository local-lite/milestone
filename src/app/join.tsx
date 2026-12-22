import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { previewFamilyInvite } from '../services/familyService';
import { setPendingInviteCodeSync } from '../services/settingsService';

type JoinRole = 'parent' | 'caregiver' | 'kid';

const ROLES: { value: JoinRole; label: string }[] = [
  { value: 'parent', label: 'Parent' },
  { value: 'caregiver', label: 'Caregiver' },
  { value: 'kid', label: 'Family' },
];

interface FamilyPreview {
  found: boolean;
  familyId?: string;
  name?: string;
  ownerName?: string;
  memberCount?: number;
  children?: { id: string; name: string }[];
  error?: string;
}

export default function JoinFamilyScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const inviteCode = (code || '').trim().toUpperCase();
  const router = useRouter();
  const { colors } = useTheme();
  const { isSignedIn, isLoadingAuth, currentUser, joinExistingFamily } =
    useApp();

  const [preview, setPreview] = useState<FamilyPreview | null>(null);
  const [role, setRole] = useState<JoinRole>('parent');
  const [isJoining, setIsJoining] = useState(false);

  const isLoadingPreview = Boolean(
    isSignedIn && currentUser && inviteCode && preview === null,
  );

  useEffect(() => {
    if (!isSignedIn || !currentUser || !inviteCode) return;
    let cancelled = false;
    previewFamilyInvite(inviteCode, currentUser.id, currentUser.provider)
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {
        if (!cancelled) {
          setPreview({
            found: false,
            error: 'Could not verify invite code.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, currentUser, inviteCode]);

  const handleClose = () => {
    setPendingInviteCodeSync(null);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(isSignedIn ? '/(tabs)' : '/login');
    }
  };

  const handleJoin = async () => {
    if (!currentUser || !inviteCode) return;
    setIsJoining(true);
    try {
      const res = await joinExistingFamily(
        inviteCode,
        currentUser.name,
        role,
      );
      if (res.success) {
        setPendingInviteCodeSync(null);
        Alert.alert(
          res.alreadyMember ? 'Already a Member' : 'Request Sent',
          res.message ||
            (res.alreadyMember
              ? `You are already a member of ${res.name || 'this family'}.`
              : `Your request to join ${res.name || 'this family'} has been sent to the owner for approval.`),
          [{ text: 'OK', onPress: () => router.replace('/(tabs)') }],
        );
      } else {
        Alert.alert(
          'Could Not Join',
          res.error || 'Please check the invite code and try again.',
        );
      }
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.content}>
        <View style={[styles.iconBadge, { backgroundColor: colors.primary }]}>
          <Ionicons name="people" size={32} color={colors.onPrimary} />
        </View>

        <Text style={[styles.title, { color: colors.onSurface }]}>
          Join Family
        </Text>

        {inviteCode ? (
          <Text
            style={[
              styles.codePill,
              {
                color: colors.primary,
                backgroundColor: colors.primaryContainer,
              },
            ]}
          >
            {inviteCode}
          </Text>
        ) : (
          <Text
            style={[styles.subtitle, { color: colors.onSurfaceVariant }]}
          >
            This invite link is missing a valid family code.
          </Text>
        )}

        {isLoadingAuth || isLoadingPreview ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginTop: 24 }}
          />
        ) : !isSignedIn ? (
          <>
            <Text
              style={[styles.subtitle, { color: colors.onSurfaceVariant }]}
            >
              Sign in first to accept this family invite, then re-open the link
              or enter code {inviteCode} in Settings.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                if (inviteCode) setPendingInviteCodeSync(inviteCode);
                router.replace('/login');
              }}
            >
              <Text
                style={[styles.primaryBtnText, { color: colors.onPrimary }]}
              >
                Sign In to Join
              </Text>
            </TouchableOpacity>
          </>
        ) : inviteCode && preview?.found ? (
          <>
            <Text style={[styles.familyName, { color: colors.onSurface }]}>
              {preview.name}
            </Text>
            <Text
              style={[styles.subtitle, { color: colors.onSurfaceVariant }]}
            >
              Hosted by {preview.ownerName || 'Family Owner'} •{' '}
              {preview.memberCount ?? 1} member
              {preview.memberCount === 1 ? '' : 's'}
              {preview.children && preview.children.length > 0
                ? ` • ${preview.children.length} child profile${preview.children.length === 1 ? '' : 's'}`
                : ''}
            </Text>

            <View style={styles.roleRow}>
              {ROLES.map((r) => {
                const selected = role === r.value;
                return (
                  <TouchableOpacity
                    key={r.value}
                    style={[
                      styles.roleChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.surfaceVariant,
                      },
                    ]}
                    onPress={() => setRole(r.value)}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: selected ? colors.onPrimary : colors.onSurface,
                      }}
                    >
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isJoining ? 0.65 : 1,
                },
              ]}
              onPress={handleJoin}
              disabled={isJoining}
            >
              {isJoining ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text
                  style={[styles.primaryBtnText, { color: colors.onPrimary }]}
                >
                  Request to Join Family
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : inviteCode && preview && !preview.found ? (
          <Text
            style={[styles.subtitle, { color: colors.error }]}
          >
            {preview.error || 'Invite code not found or no longer valid.'}
          </Text>
        ) : null}

        <TouchableOpacity style={styles.secondaryBtn} onPress={handleClose}>
          <Text
            style={[
              styles.secondaryBtnText,
              { color: colors.onSurfaceVariant },
            ]}
          >
            Cancel
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  familyName: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
  },
  codePill: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  roleChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
