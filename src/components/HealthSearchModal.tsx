import { Ionicons } from '@expo/vector-icons';
import type { LocalFirstClient } from 'local-lite';
import { useSearch } from 'local-lite/react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppThemeColors } from '../constants/theme';
import { getSyncClient } from '../db';
import { ensureSearchIndices } from '../services/searchService';
import type { DoctorVisit, Medication, SymptomLog } from '../types';

interface HealthSearchModalProps {
  visible: boolean;
  colors: AppThemeColors;
  userId?: string | null;
  provider?: 'google' | 'github' | 'local' | 'demo';
  onClose: () => void;
}

/**
 * Full-text search modal across visits, symptoms, and medications powered by
 * local-lite SQLite FTS5 (`useSearch`).
 */
export const HealthSearchModal: React.FC<HealthSearchModalProps> = ({
  visible,
  colors,
  userId,
  provider,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
  const visitsSearch = useSearch<DoctorVisit>(client, 'visits', trimmed, {
    limit: 15,
    highlight: false,
  });
  const symptomsSearch = useSearch<SymptomLog>(client, 'symptoms', trimmed, {
    limit: 15,
    highlight: false,
  });
  const medsSearch = useSearch<Medication>(client, 'medications', trimmed, {
    limit: 15,
    highlight: false,
  });

  const loading =
    visitsSearch.loading || symptomsSearch.loading || medsSearch.loading;
  const totalCount =
    visitsSearch.results.length +
    symptomsSearch.results.length +
    medsSearch.results.length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, 16), paddingBottom: insets.bottom },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Search Health Records</Text>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search visits, symptoms, medications, notes..."
            placeholderTextColor={colors.onSurfaceVariant}
            value={query}
            onChangeText={setQuery}
            autoFocus
            clearButtonMode="while-editing"
          />
          {loading && <ActivityIndicator size="small" color={colors.primary} />}
        </View>

        <ScrollView
          style={styles.results}
          contentContainerStyle={{ paddingBottom: 32, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {!trimmed ? (
            <Text style={styles.emptyText}>
              Type a keyword (e.g. fever, ear, ibuprofen, checkup) to search
              your saved notes, visits, symptoms, and medicines.
            </Text>
          ) : !loading && totalCount === 0 ? (
            <Text style={styles.emptyText}>
              No matching records found for &quot;{trimmed}&quot;.
            </Text>
          ) : null}

          {visitsSearch.results.length > 0 && (
            <View style={styles.group}>
              <Text style={styles.groupTitle}>
                Doctor Visits ({visitsSearch.results.length})
              </Text>
              {visitsSearch.results.map((r) => (
                <View key={r.rowId} style={styles.resultCard}>
                  <Text style={styles.resultTitle}>
                    {r.data?.reason || 'Doctor Visit'}
                  </Text>
                  <Text style={styles.resultSub}>
                    {[r.data?.date, r.data?.pediatricianName, r.data?.clinic]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                  {r.data?.diagnosis ? (
                    <Text style={styles.resultBody}>{r.data.diagnosis}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {symptomsSearch.results.length > 0 && (
            <View style={styles.group}>
              <Text style={styles.groupTitle}>
                Symptoms ({symptomsSearch.results.length})
              </Text>
              {symptomsSearch.results.map((r) => (
                <View key={r.rowId} style={styles.resultCard}>
                  <Text style={styles.resultTitle}>
                    {r.data?.symptomType || 'Symptom'} ({r.data?.severity || ''})
                  </Text>
                  <Text style={styles.resultSub}>
                    {r.data?.timestamp
                      ? new Date(r.data.timestamp).toLocaleDateString()
                      : ''}
                  </Text>
                  {r.data?.notes ? (
                    <Text style={styles.resultBody}>{r.data.notes}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}

          {medsSearch.results.length > 0 && (
            <View style={styles.group}>
              <Text style={styles.groupTitle}>
                Medications ({medsSearch.results.length})
              </Text>
              {medsSearch.results.map((r) => (
                <View key={r.rowId} style={styles.resultCard}>
                  <Text style={styles.resultTitle}>
                    {r.data?.name || 'Medication'}
                  </Text>
                  <Text style={styles.resultSub}>
                    {[r.data?.dosage, r.data?.frequency, r.data?.reason]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                  {r.data?.notes ? (
                    <Text style={styles.resultBody}>{r.data.notes}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    title: { fontSize: 19, fontWeight: '700', color: colors.onSurface },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 16,
    },
    searchInput: { flex: 1, fontSize: 15, color: colors.onSurface },
    results: { flex: 1 },
    emptyText: {
      textAlign: 'center',
      color: colors.onSurfaceVariant,
      fontSize: 14,
      marginTop: 28,
      paddingHorizontal: 16,
    },
    group: { gap: 8 },
    groupTitle: {
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      color: colors.onSurfaceVariant,
      marginLeft: 4,
    },
    resultCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.outlineVariant,
      padding: 12,
      gap: 4,
    },
    resultTitle: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
    resultSub: { fontSize: 12, color: colors.onSurfaceVariant },
    resultBody: { fontSize: 13, color: colors.onSurface, marginTop: 2 },
  });
