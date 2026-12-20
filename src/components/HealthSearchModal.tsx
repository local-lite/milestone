import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { LocalFirstClient } from 'local-lite';
import { useSearch } from 'local-lite/react';
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { getSyncClient } from '../db';
import { ensureSearchIndices } from '../services/searchService';
import type { DoctorVisit, Medication, SymptomLog } from '../types';
import { ModalSheet } from './ModalSheet';

const VISIT_SEARCH_OPTIONS = {
  limit: 15,
  highlight: false,
  select: ['id', 'childId', 'reason', 'date', 'pediatricianName', 'clinic'],
};
const SYMPTOM_SEARCH_OPTIONS = {
  limit: 15,
  highlight: false,
  select: ['id', 'childId', 'symptomType', 'severity', 'notes'],
};
const MED_SEARCH_OPTIONS = {
  limit: 15,
  highlight: false,
  select: ['id', 'childId', 'name', 'dosage', 'frequency'],
};

interface HealthSearchModalProps {
  visible: boolean;
  colors: AppThemeColors;
  userId?: string | null;
  provider?: 'google' | 'local' | 'demo';
  onClose: () => void;
}

export const HealthSearchModal: React.FC<HealthSearchModalProps> = ({
  visible,
  colors,
  userId,
  provider,
  onClose,
}) => {
  const router = useRouter();
  const { setActiveChildId } = useApp();
  const [client, setClient] = useState<LocalFirstClient | null>(null);
  const [query, setQuery] = useState('');

  const openResult = (
    pathname: '/(tabs)/care' | '/(tabs)/health',
    params: Record<string, string>,
    childId?: string,
  ) => {
    if (childId) setActiveChildId(childId);
    onClose();
    if (router.canDismiss()) router.dismiss();
    router.navigate({ pathname, params } as any);
  };

  useEffect(() => {
    if (!visible || !userId) return;
    let active = true;
    getSyncClient(userId, provider)
      .then(async (c) => {
        await ensureSearchIndices(c);
        if (active) setClient(c);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible, userId, provider]);

  const trimmed = query.trim();
  const visits = useSearch<DoctorVisit>(
    client,
    'visits',
    trimmed,
    VISIT_SEARCH_OPTIONS,
  );
  const symptoms = useSearch<SymptomLog>(
    client,
    'symptoms',
    trimmed,
    SYMPTOM_SEARCH_OPTIONS,
  );
  const meds = useSearch<Medication>(
    client,
    'medications',
    trimmed,
    MED_SEARCH_OPTIONS,
  );

  const loading = visits.loading || symptoms.loading || meds.loading;
  const total =
    visits.results.length + symptoms.results.length + meds.results.length;

  return (
    <ModalSheet
      visible={visible}
      title="Search Health Records"
      subtitle="Find visits, symptoms & medicines instantly"
      onClose={onClose}
      footer={null}
    >
      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.surfaceVariant,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
        <TextInput
          style={{ flex: 1, fontSize: 15, color: colors.onSurface }}
          placeholder="Search fever, checkup, vitamin..."
          placeholderTextColor={colors.onSurfaceVariant}
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
        {loading && <ActivityIndicator size="small" color={colors.primary} />}
      </View>

      {!trimmed ? (
        <Text style={[styles.empty, { color: colors.onSurfaceVariant }]}>
          Type a keyword to search your saved notes, visits, symptoms, and
          medicines.
        </Text>
      ) : !loading && total === 0 ? (
        <Text style={[styles.empty, { color: colors.onSurfaceVariant }]}>
          No matching records found for &quot;{trimmed}&quot;.
        </Text>
      ) : null}

      <View style={{ gap: 10 }}>
        {visits.results.map((r) => (
          <TouchableOpacity
            key={`v-${r.rowId}`}
            activeOpacity={0.75}
            onPress={() =>
              openResult('/(tabs)/care', { section: 'visits' }, r.data?.childId)
            }
            style={[
              styles.card,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.title, { color: colors.onSurface }]}>
                Visit: {r.data?.reason || 'Doctor Visit'}
              </Text>
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                {[r.data?.date, r.data?.pediatricianName, r.data?.clinic]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        ))}
        {symptoms.results.map((r) => (
          <TouchableOpacity
            key={`s-${r.rowId}`}
            activeOpacity={0.75}
            onPress={() =>
              openResult(
                '/(tabs)/care',
                { section: 'symptoms' },
                r.data?.childId,
              )
            }
            style={[
              styles.card,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.title, { color: colors.onSurface }]}>
                Symptom: {r.data?.symptomType} ({r.data?.severity})
              </Text>
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                {r.data?.notes}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        ))}
        {meds.results.map((r) => (
          <TouchableOpacity
            key={`m-${r.rowId}`}
            activeOpacity={0.75}
            onPress={() =>
              openResult('/(tabs)/health', { tab: 'meds' }, r.data?.childId)
            }
            style={[
              styles.card,
              {
                backgroundColor: colors.surfaceVariant,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.title, { color: colors.onSurface }]}>
                Medicine: {r.data?.name}
              </Text>
              <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                {[r.data?.dosage, r.data?.frequency]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        ))}
      </View>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  empty: {
    textAlign: 'center',
    fontSize: 14,
    paddingVertical: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
});
