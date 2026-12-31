import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  Card,
  EmptyState,
  ErrorBanner,
  FilterChips,
  LoadingView,
  ProgressBar,
  StatusBadge,
} from '../../components/ui';
import { api } from '../../lib/api';
import { DOCUMENT_STATUSES, formatDate, label } from '../../lib/format';
import { colors, spacing } from '../../lib/theme';
import type { Applicant, DocumentItem } from '../../lib/types';

export default function ApplicantDocumentsScreen() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErr('');
    try {
      const me = await api<Applicant>('/applicants/me');
      const list = await api<DocumentItem[]>(`/applicants/${me.id}/documents`);
      setDocs(list);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  if (loading && docs.length === 0) return <LoadingView label="Loading checklist…" />;

  const doneCount = docs.filter((d) => d.status === 'RECEIVED' || d.status === 'VERIFIED').length;
  const visible = filter ? docs.filter((d) => d.status === filter) : docs;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />

      <Card>
        <View style={styles.summaryHead}>
          <Text style={styles.summaryTitle}>Completion</Text>
          <Text style={styles.summaryCount}>
            {doneCount} of {docs.length} ready
          </Text>
        </View>
        <ProgressBar ratio={docs.length ? doneCount / docs.length : 0} color={colors.ok} height={10} />
      </Card>

      <View style={{ marginBottom: spacing.md }}>
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: '', label: `All (${docs.length})` },
            ...DOCUMENT_STATUSES.map((s) => ({
              value: s,
              label: `${label(s)} (${docs.filter((d) => d.status === s).length})`,
            })),
          ]}
        />
      </View>

      {visible.length === 0 ? (
        <EmptyState
          icon="document-outline"
          title={docs.length === 0 ? 'No documents recorded yet' : 'No matching documents'}
          subtitle={
            docs.length === 0
              ? 'Your counselor will assign your required document checklist.'
              : 'Try clearing the status filter above.'
          }
        />
      ) : (
        visible.map((d) => (
          <Card key={d.id} style={styles.docCard}>
            <View style={styles.docHead}>
              <Text style={styles.docName}>{d.documentType}</Text>
              <StatusBadge value={d.status} />
            </View>
            <Text style={styles.meta}>Received on: {formatDate(d.receivedDate)}</Text>
            {d.notes ? <Text style={styles.notes}>{d.notes}</Text> : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 28 },
  summaryHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  summaryCount: { fontSize: 13, fontWeight: '700', color: colors.ok },
  docCard: { paddingVertical: 14 },
  docHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  docName: { fontSize: 14, fontWeight: '700', color: colors.ink, flex: 1 },
  meta: { fontSize: 12.5, color: colors.muted, marginTop: 6 },
  notes: { fontSize: 12.5, color: colors.inkSoft, marginTop: 6, lineHeight: 18 },
});
