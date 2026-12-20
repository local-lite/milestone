import Ionicons from '@expo/vector-icons/Ionicons';
import type React from 'react';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import {
  buildAgeBasedRecordsForChild,
  type SeedChildResult,
} from '../db/syncHelpers';
import type { Child } from '../types';
import { computeAge } from '../utils/age';
import { ModalSheet } from './ModalSheet';

interface SeedRecordsModalProps {
  visible: boolean;
  child: Child | null;
  onClose: () => void;
}

export const SeedRecordsModal: React.FC<SeedRecordsModalProps> = ({
  visible,
  child,
  onClose,
}) => {
  const { colors, seedChildRecords } = useApp();
  const [isSeeding, setIsSeeding] = useState(false);
  const [result, setResult] = useState<SeedChildResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const birthDate = child?.birthDate;
  const plan = useMemo(
    () => (birthDate ? buildAgeBasedRecordsForChild(birthDate) : null),
    [birthDate],
  );
  const age = useMemo(
    () => (birthDate ? computeAge(birthDate) : null),
    [birthDate],
  );

  if (!child || !plan || !age) return null;

  const handleClose = () => {
    if (isSeeding) return;
    setResult(null);
    setError(null);
    onClose();
  };

  const handleConfirm = async () => {
    setIsSeeding(true);
    setError(null);
    try {
      const res = await seedChildRecords(child.id);
      setResult(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to seed records. Please try again.');
    } finally {
      setIsSeeding(false);
    }
  };

  const statItems = [
    {
      label: 'Milestones',
      count: result ? result.milestonesSeeded : plan.milestones.length,
      icon: 'ribbon-outline' as const,
    },
    {
      label: 'Vaccines',
      count: result ? result.vaccinesSeeded : plan.vaccines.length,
      icon: 'shield-checkmark-outline' as const,
    },
    {
      label: 'Baby Teeth',
      count: result ? result.teethSeeded : plan.teeth.length,
      icon: 'happy-outline' as const,
    },
  ];

  return (
    <ModalSheet
      visible={visible}
      title={
        result
          ? result.totalSeeded === 0
            ? 'Already Up to Date'
            : 'Records Seeded'
          : `Seed Records for ${child.name}`
      }
      subtitle={`Born ${child.birthDate} • ${age.formatted}`}
      onClose={handleClose}
      onSave={result ? undefined : () => void handleConfirm()}
      saveLabel={isSeeding ? 'Seeding...' : 'Seed Records'}
      saveIcon="sparkles"
      saveDisabled={isSeeding}
      footer={
        result ? (
          <View
            style={[
              styles.doneFooter,
              { borderTopColor: colors.outlineVariant },
            ]}
          >
            <TouchableOpacity
              style={[styles.doneBtn, { backgroundColor: colors.primary }]}
              onPress={handleClose}
              activeOpacity={0.8}
            >
              <Text style={[styles.doneBtnText, { color: colors.onPrimary }]}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
        ) : undefined
      }
    >
      {result ? (
        <View style={styles.resultBanner}>
          <View
            style={[
              styles.resultIconWrap,
              { backgroundColor: colors.primaryContainer },
            ]}
          >
            <Ionicons
              name="checkmark-circle"
              size={30}
              color={colors.primary}
            />
          </View>
          <Text style={[styles.bodyText, { color: colors.onSurface }]}>
            {result.totalSeeded === 0
              ? `All age-expected milestones, vaccines, and baby teeth for ${child.name} were already completed.`
              : `Completed ${result.totalSeeded} age-expected records for ${child.name} based on their date of birth.`}
          </Text>
        </View>
      ) : (
        <Text style={[styles.bodyText, { color: colors.onSurfaceVariant }]}>
          Automatically mark all milestones, vaccines, and baby teeth expected
          by {child.name}&apos;s age as completed with realistic schedule dates.
        </Text>
      )}

      <View style={styles.statsRow}>
        {statItems.map((item) => (
          <View
            key={item.label}
            style={[
              styles.statTile,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <Ionicons name={item.icon} size={20} color={colors.primary} />
            <Text style={[styles.statCount, { color: colors.onSurface }]}>
              {item.count}
            </Text>
            <Text
              style={[styles.statLabel, { color: colors.onSurfaceVariant }]}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {!result && (
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: colors.surfaceVariant,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={colors.primary}
          />
          <Text style={[styles.noteText, { color: colors.onSurfaceVariant }]}>
            Existing completed records and notes will be preserved and never
            overwritten.
          </Text>
        </View>
      )}

      {error && (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: colors.errorContainer,
              borderColor: colors.error,
            },
          ]}
        >
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={colors.error}
          />
          <Text style={[styles.errorText, { color: colors.error }]}>
            {error}
          </Text>
        </View>
      )}
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  resultBanner: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  resultIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  statCount: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  doneFooter: {
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  doneBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
