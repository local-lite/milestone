import Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { ModalSheet, createFormStyles } from './ModalSheet';

interface InviteFamilyModalProps {
  visible: boolean;
  onClose: () => void;
}

export const InviteFamilyModal: React.FC<InviteFamilyModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors, family, childrenList, sendInviteViaEmail } = useApp();
  const s = useMemo(() => createFormStyles(colors), [colors]);
  const [shared, setShared] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [isSending, setIsSending] = useState(false);

  const inviteCode = family?.inviteCode || 'Unavailable';
  const familyName = family?.name || 'My Family';
  const convexSiteUrl = (
    process.env.EXPO_PUBLIC_CONVEX_SITE_URL ||
    process.env.EXPO_PUBLIC_CONVEX_URL?.replace(
      /\.convex\.cloud\/?$/,
      '.convex.site',
    ) ||
    ''
  ).replace(/\/+$/, '');
  const inviteLink =
    convexSiteUrl && inviteCode !== 'Unavailable' && inviteCode !== 'FAM-LOCAL'
      ? `${convexSiteUrl}/join?code=${encodeURIComponent(inviteCode)}`
      : '';

  const handleShare = async () => {
    try {
      const linkLine = inviteLink ? `\n\nTap to join: ${inviteLink}` : '';
      await Share.share({
        message: `Join our family "${familyName}" on Milestone!${linkLine}\n\nOr enter invite code: ${inviteCode}`,
        title: `Join ${familyName} on Milestone`,
      });
      setShared(true);
      setTimeout(() => setShared(false), 3000);
    } catch {}
  };

  const handleSendEmail = async () => {
    const email = recipientEmail.trim();
    if (!email || !email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setIsSending(true);
    try {
      const res = await sendInviteViaEmail(email, customNote);
      if (res.success) {
        Alert.alert(
          'Invitation Sent!',
          res.message ||
            `An invitation with code ${inviteCode} was sent to ${email}.`,
        );
        setRecipientEmail('');
        setCustomNote('');
      } else {
        Alert.alert('Send Failed', res.error || 'Could not send invitation.');
      }
    } catch (err) {
      Alert.alert(
        'Send Failed',
        err instanceof Error ? err.message : 'Could not send invitation.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Invite to Family"
      subtitle="Share children & health notes with co-parents or caregivers"
      onClose={onClose}
      footer={null}
    >
      <View
        style={[
          styles.codeBox,
          {
            backgroundColor: colors.primaryContainer,
            borderColor: colors.primary,
          },
        ]}
      >
        <Text style={[styles.codeLabel, { color: colors.onPrimaryContainer }]}>
          FAMILY INVITE CODE
        </Text>
        <Text style={[styles.codeValue, { color: colors.primary }]}>
          {inviteCode}
        </Text>
        <Text style={{ fontSize: 12, color: colors.onPrimaryContainer }}>
          Shares {childrenList.length} child profile
          {childrenList.length === 1 ? '' : 's'} in {familyName}
        </Text>
        <TouchableOpacity
          style={[styles.shareBtn, { backgroundColor: colors.primary }]}
          onPress={handleShare}
          activeOpacity={0.8}
        >
          <Ionicons
            name={shared ? 'checkmark-circle' : 'share-social-outline'}
            size={18}
            color={colors.onPrimary}
          />
          <Text style={[styles.btnText, { color: colors.onPrimary }]}>
            {shared ? 'Shared!' : 'Share Invite Link'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>Or Send by Email</Text>
        <TextInput
          style={s.input}
          placeholder="Co-parent or caregiver email"
          placeholderTextColor={colors.onSurfaceVariant}
          autoCapitalize="none"
          keyboardType="email-address"
          value={recipientEmail}
          onChangeText={setRecipientEmail}
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.label}>Personal Note (Optional)</Text>
        <TextInput
          style={[s.input, s.textArea]}
          placeholder="e.g. Join so we can both track vaccines and medicines"
          placeholderTextColor={colors.onSurfaceVariant}
          multiline
          value={customNote}
          onChangeText={setCustomNote}
        />
      </View>

      <TouchableOpacity
        style={[
          styles.sendBtn,
          {
            backgroundColor: colors.primary,
            opacity: isSending || !recipientEmail.trim() ? 0.55 : 1,
          },
        ]}
        onPress={handleSendEmail}
        disabled={isSending || !recipientEmail.trim()}
      >
        {isSending ? (
          <ActivityIndicator color={colors.onPrimary} size="small" />
        ) : (
          <Text style={[styles.btnText, { color: colors.onPrimary }]}>
            Send Email Invite
          </Text>
        )}
      </TouchableOpacity>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  codeBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  codeValue: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 6,
  },
  sendBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
