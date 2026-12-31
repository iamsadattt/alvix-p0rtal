import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  OutlineButton,
  ProgressBar,
  StatusBadge,
} from '../../components/ui';
import { api, downloadAndSharePdf } from '../../lib/api';
import { formatDate, stageProgress } from '../../lib/format';
import { colors, spacing } from '../../lib/theme';
import type { ApplicationItem, PagedResponse } from '../../lib/types';

export default function ApplicantApplicationsScreen() {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErr('');
    try {
      const res = await api<PagedResponse<ApplicationItem>>('/applications?limit=100');
      setApps(res.items);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load applications.');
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

  async function openPdf(app: ApplicationItem) {
    setBusyId(app.id);
    setErr('');
    try {
      await downloadAndSharePdf(`/reports/applications/${app.id}/pdf`, `${app.applicationId}.pdf`);
    } catch (e: any) {
      setErr(e?.message || 'Could not download application PDF.');
    } finally {
      setBusyId(null);
    }
  }

  if (loading && apps.length === 0) return <LoadingView label="Loading applications…" />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />
      {apps.length === 0 ? (
        <EmptyState
          icon="layers-outline"
          title="No applications yet"
          subtitle="Submitted university applications will appear here with live stage tracking."
        />
      ) : (
        apps.map((app) => {
          const prog = stageProgress(app.status);
          return (
            <Card key={app.id}>
              <View style={styles.head}>
                <Text style={styles.appId}>{app.applicationId}</Text>
                <StatusBadge value={app.status} />
              </View>
              <Text style={styles.uni}>{app.university?.name ?? '—'}</Text>
              <Text style={styles.meta}>
                {app.program?.name ?? '—'} • {app.major?.name ?? '—'}
              </Text>
              <View style={styles.row}>
                <Text style={styles.detail}>Intake: {app.intake?.name ?? '—'}</Text>
                <Text style={styles.detail}>Date: {formatDate(app.applicationDate)}</Text>
              </View>

              <View style={{ marginTop: 12 }}>
                <View style={styles.stageHead}>
                  <Text style={styles.stageLabel}>
                    {prog.terminalBad
                      ? 'Application closed'
                      : `Stage ${prog.step} of ${prog.total}`}
                  </Text>
                </View>
                <ProgressBar
                  ratio={prog.terminalBad ? 1 : prog.step / prog.total}
                  color={prog.terminalBad ? colors.bad : colors.accent500}
                  height={7}
                />
              </View>

              {app.notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesLabel}>Counselor notes</Text>
                  <Text style={styles.notesText}>{app.notes}</Text>
                </View>
              ) : null}

              <OutlineButton
                title="View / Share PDF Sheet"
                icon="document-text-outline"
                loading={busyId === app.id}
                onPress={() => openPdf(app)}
                style={{ marginTop: 12 }}
              />
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 28 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  appId: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  uni: { fontSize: 16, fontWeight: '700', color: colors.brand800 },
  meta: { fontSize: 13, color: colors.inkSoft, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, gap: 8 },
  detail: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  stageLabel: { fontSize: 11.5, color: colors.muted, fontWeight: '600' },
  notesBox: {
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  notesLabel: { fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  notesText: { fontSize: 12.5, color: colors.inkSoft, marginTop: 2, lineHeight: 18 },
});
