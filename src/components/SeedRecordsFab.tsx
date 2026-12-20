import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { buildAgeBasedRecordsForChild } from '../db/syncHelpers';
import { SeedRecordsModal } from './SeedRecordsModal';

export function SeedRecordsFab() {
  const insets = useSafeAreaInsets();
  const { activeChild, milestoneRecords, can, colors, isDark } = useApp();

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const birthDate = activeChild?.birthDate;
  const expectedPlan = useMemo(
    () => (birthDate ? buildAgeBasedRecordsForChild(birthDate) : null),
    [birthDate],
  );

  const hasAchievedMilestones = useMemo(
    () => milestoneRecords.some((m) => m.status === 'achieved'),
    [milestoneRecords],
  );

  if (!activeChild || !can('update', 'children')) {
    return null;
  }

  const showFab =
    Boolean(expectedPlan && expectedPlan.milestones.length > 0) &&
    !hasAchievedMilestones &&
    !dismissedIds.includes(activeChild.id);

  if (!showFab && !isModalOpen) {
    return null;
  }

  const handleDismiss = () => {
    setDismissedIds((prev) =>
      prev.includes(activeChild.id) ? prev : [...prev, activeChild.id],
    );
  };

  return (
    <>
      {showFab && (
        <View
          pointerEvents="box-none"
          style={[
            styles.wrapper,
            {
              bottom: 58 + insets.bottom + 14,
            },
          ]}
        >
          <View
            style={[
              styles.pill,
              {
                backgroundColor: colors.primary,
                shadowColor: isDark ? '#000000' : '#0F172A',
              },
            ]}
          >
            <TouchableOpacity
              style={styles.mainBtn}
              onPress={() => setIsModalOpen(true)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Seed age-expected records for ${activeChild.name}`}
            >
              <Ionicons name="sparkles" size={16} color={colors.onPrimary} />
              <Text style={[styles.label, { color: colors.onPrimary }]}>
                Seed Records
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.dismissBtn,
                { borderLeftColor: 'rgba(255,255,255,0.25)' },
              ]}
              onPress={handleDismiss}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Dismiss seed records button"
            >
              <Ionicons name="close" size={16} color={colors.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <SeedRecordsModal
        visible={isModalOpen}
        child={activeChild}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 16,
    zIndex: 40,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  mainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  dismissBtn: {
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 12,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
});
