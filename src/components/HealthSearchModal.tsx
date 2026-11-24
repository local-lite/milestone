import { Ionicons } from '@expo/vector-icons';
import type { LocalFirstClient } from 'local-lite';
import { useSearch } from 'local-lite/react';
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { AppThemeColors } from '../constants/theme';
import { getSyncClient } from '../db';
import { ensureSearchIndices } from '../services/searchService';
import type { DoctorVisit, Medication, SymptomLog } from '../types';
import { ModalSheet } from './ModalSheet';

interface HealthSearchModalProps {
  visible: boolean;
  colors: AppThemeColors;
  userId?: string | null;
  provider?: 'google' | 'github' | 'local' | 'demo';
  onClose: () => void;
}

export const HealthSearchModal: React.FC<HealthSearchModalProps> = ({
  visible,
  colors,
  userId,
  provider,
  onClose,
}) => {
  const [client, setClient] = useState<LocalFirstClient | null>(null);
  const [query, setQuery] = useState('');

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
  const visits = useSearch<DoctorVisit>(client, 'visits', trimmed, { limit: 15, highlight: false });
  const symptoms = useSearch<SymptomLog>(client, 'symptoms', trimmed, { limit: 15, highlight: false });
  const meds = useSearch<Medication>(client, 'medications', trimmed, { limit: 15, highlight: false });

  const loading = visits.loading || symptoms.loading || meds.loading;
  const total = visits.results.length + symptoms.results.length + meds.results.length;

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
          { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant },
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
          Type a keyword to search your saved notes, visits, symptoms, and medicines.
        </Text>
      ) : !loading && total === 0 ? (
        <Text style={[styles.empty, { color: colors.onSurfaceVariant }]}>
          No matching records found for &quot;{trimmed}&quot;.
        </Text>
      ) : null}

      <View style={{ gap: 10 }}>
        {visits.results.map((r) => (
          <View
            key={`v-${r.rowId}`}
            style={[styles.card, { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant }]}
          >
            <Text style={[styles.title, { color: colors.onSurface }]}>
              Visit: {r.data?.reason || 'Doctor Visit'}
            </Text>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              {[r.data?.date, r.data?.pediatricianName, r.data?.clinic].filter(Boolean).join(' • ')}
            </Text>
          </View>
        ))}
        {symptoms.results.map((r) => (
          <View
            key={`s-${r.rowId}`}
            style={[styles.card, { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant }]}
          >
            <Text style={[styles.title, { color: colors.onSurface }]}>
              Symptom: {r.data?.symptomType} ({r.data?.severity})
            </Text>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              {r.data?.notes}
            </Text>
          </View>
        ))}
        {meds.results.map((r) => (
          <View
            key={`m-${r.rowId}`}
            style={[styles.card, { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant }]}
          >
            <Text style={[styles.title, { color: colors.onSurface }]}>
              Medicine: {r.data?.name}
            </Text>
            <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
              {[r.data?.dosage, r.data?.frequency].filter(Boolean).join(' • ')}
            </Text>
          </View>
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
  empty: { textAlign: 'center', fontSize: 14, paddingVertical: 20 },
  card: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  title: { fontSize: 14, fontWeight: '700' },
});
