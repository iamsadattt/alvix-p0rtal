import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FadeInView } from '../../components/motion';
import { StatusSheet } from '../../components/StatusSheet';
import {
  Card,
  ErrorBanner,
  LoadingView,
  ProgressBar,
  SectionHeader,
  StatTile,
  StatusBadge,
} from '../../components/ui';
import { api, downloadAndSharePdf, patch } from '../../lib/api';
import { APPLICATION_STATUSES, formatDate, fullName, label, urgencyLabel } from '../../lib/format';
import { colors, spacing } from '../../lib/theme';
import type { DashboardStats } from '../../lib/types';

function BreakdownBars({ rows, color }: { rows: { label: string; count: number }[]; color: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (rows.length === 0) return <Text style={styles.empty}>No data yet.</Text>;
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r) => (
        <View key={r.label}>
          <View style={styles.barHead}>
            <Text style={styles.barLabel} numberOfLines={1}>
              {r.label}
            </Text>
            <Text style={styles.barCount}>{r.count}</Text>
          </View>
          <ProgressBar ratio={r.count / max} color={color} height={7} />
        </View>
      ))}
    </View>
  );
}

export default function StaffDashboardScreen() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState<DashboardStats['recentApplications'][number] | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErr('');
    try {
      setStats(await api<DashboardStats>('/dashboard/stats'));
    } catch (e: any) {
      setErr(e?.message || 'Failed to load dashboard.');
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

  if (loading && !stats) return <LoadingView label="Loading dashboard…" />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />

      {stats && (
        <>
          <FadeInView delay={0} offsetY={12} style={styles.grid}>
            <StatTile
              value={stats.totals.applicants}
              title="Applicants"
              icon="people-outline"
              accent={colors.accent500}
              onPress={() => router.push('/(staff)/applicants')}
            />
            <StatTile
              value={stats.totals.applications}
              title="Applications"
              icon="layers-outline"
              accent={colors.purple}
              onPress={() => router.push('/(staff)/applications')}
            />
            <StatTile
              value={stats.totals.pendingDocuments}
              title="Pending Docs"
              icon="document-text-outline"
              accent={colors.warn}
            />
            <StatTile
              value={stats.totals.universities}
              title="Universities"
              icon="school-outline"
              accent={colors.ok}
              onPress={() => router.push('/(staff)/universities')}
            />
            <StatTile
              value={stats.totals.programs}
              title="Programs"
              icon="ribbon-outline"
              accent={colors.sky}
              onPress={() => router.push('/(staff)/programs')}
            />
            <StatTile
              value={stats.totals.majors}
              title="Majors"
              icon="book-outline"
              accent={colors.accent600}
              onPress={() => router.push('/(staff)/majors')}
            />
            <StatTile
              value={stats.totals.areas}
              title="Areas"
              icon="location-outline"
              accent={colors.ok}
              onPress={() => router.push('/(staff)/areas')}
            />
            <StatTile
              value={stats.totals.intakes}
              title="Intakes"
              icon="calendar-outline"
              accent={colors.purple}
              onPress={() => router.push('/(staff)/intakes')}
            />
          </FadeInView>

          <FadeInView delay={90} offsetY={14}>
            <Card>
              <SectionHeader title="New Applicants Growth" />
              <View style={styles.growthRow}>
                <View style={styles.growthBox}>
                  <Text style={styles.growthNum}>{stats.applicantsOverTime?.thisMonth ?? 0}</Text>
                  <Text style={styles.rowSub}>This month</Text>
                </View>
                <View style={styles.growthBox}>
                  <Text style={styles.growthNum}>{stats.applicantsOverTime?.lastMonth ?? 0}</Text>
                  <Text style={styles.rowSub}>Last month</Text>
                </View>
              </View>
            </Card>
          </FadeInView>

          <SectionHeader
            title="Passports Expiring (≤ 6 mo)"
            subtitle={`${stats.passportsExpiring.length} flagged`}
          />
          <Card>
            {stats.passportsExpiring.length === 0 ? (
              <Text style={styles.empty}>No passports expiring soon.</Text>
            ) : (
              stats.passportsExpiring.map((p, idx) => (
                <Pressable
                  key={p.id}
                  onPress={() => router.push(`/(staff)/applicant/${p.id}`)}
                  style={[styles.listRow, idx === stats.passportsExpiring.length - 1 && styles.lastRow]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{fullName(p.firstName, p.lastName)}</Text>
                    <Text style={styles.rowSub}>{p.passportNumber}</Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.warnDate}>{formatDate(p.date)}</Text>
                    <Text style={styles.rowSub}>{urgencyLabel(p.date)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
                </Pressable>
              ))
            )}
          </Card>

          <SectionHeader
            title="Bank Certificates Maturing (≤ 30 d)"
            subtitle={`${stats.bankMaturing.length} flagged`}
          />
          <Card>
            {stats.bankMaturing.length === 0 ? (
              <Text style={styles.empty}>No bank deposits maturing within 30 days.</Text>
            ) : (
              stats.bankMaturing.map((b, idx) => (
                <Pressable
                  key={b.id}
                  onPress={() => router.push(`/(staff)/applicant/${b.id}`)}
                  style={[styles.listRow, idx === stats.bankMaturing.length - 1 && styles.lastRow]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{fullName(b.firstName, b.lastName)}</Text>
                    <Text style={styles.rowSub}>{b.passportNumber}</Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.warnDate}>{formatDate(b.date)}</Text>
                    <Text style={styles.rowSub}>{urgencyLabel(b.date)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
                </Pressable>
              ))
            )}
          </Card>

          <SectionHeader
            title="Incomplete Profiles"
            subtitle={`${stats.incompleteApplicants.length} missing key fields`}
          />
          <Card>
            {stats.incompleteApplicants.length === 0 ? (
              <Text style={styles.empty}>All applicant profiles look complete.</Text>
            ) : (
              stats.incompleteApplicants.map((a, idx) => (
                <Pressable
                  key={a.id}
                  onPress={() => router.push(`/(staff)/applicant/${a.id}`)}
                  style={[styles.listRow, idx === stats.incompleteApplicants.length - 1 && styles.lastRow]}
                >
                  <Text style={[styles.rowTitle, { flex: 1 }]}>{fullName(a.firstName, a.lastName)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
                </Pressable>
              ))
            )}
          </Card>

          <Card>
            <SectionHeader title="Applications by Status" />
            <BreakdownBars
              color={colors.accent500}
              rows={stats.applicationsByStatus.map((r) => ({ label: label(r.status), count: r.count }))}
            />
          </Card>

          <Card>
            <SectionHeader title="Applications by Intake" />
            <BreakdownBars
              color={colors.purple}
              rows={(stats.applicationsByIntake ?? []).map((r) => ({ label: r.intake, count: r.count }))}
            />
          </Card>

          <Card>
            <SectionHeader title="Documents by Status" />
            <BreakdownBars
              color={colors.ok}
              rows={stats.documentsByStatus.map((r) => ({ label: label(r.status), count: r.count }))}
            />
          </Card>

          <Card>
            <SectionHeader title="Top Universities" />
            <BreakdownBars
              color={colors.brand700}
              rows={(stats.topUniversities ?? []).map((r) => ({ label: r.name, count: r.count }))}
            />
          </Card>

          <Card>
            <SectionHeader title="Top Programs" />
            <BreakdownBars
              color={colors.sky}
              rows={(stats.topPrograms ?? []).map((r) => ({ label: r.name, count: r.count }))}
            />
          </Card>

          <Card>
            <SectionHeader title="Applicants by Country" />
            <BreakdownBars
              color={colors.ok}
              rows={(stats.applicantDistributionByCountry ?? []).map((r) => ({
                label: r.country,
                count: r.count,
              }))}
            />
          </Card>

          <SectionHeader title="Recent Applications" subtitle="Tap to quick-update status" />
          <Card>
            {stats.recentApplications.length === 0 ? (
              <Text style={styles.empty}>No applications submitted yet.</Text>
            ) : (
              stats.recentApplications.map((a, idx) => (
                <Pressable
                  key={a.id}
                  onPress={() => setEditing(a)}
                  style={[styles.listRow, idx === stats.recentApplications.length - 1 && styles.lastRow]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{a.applicationId}</Text>
                    <Text style={styles.rowSub}>
                      {fullName(a.firstName, a.lastName)} • {a.university}
                    </Text>
                  </View>
                  <StatusBadge value={a.status} />
                </Pressable>
              ))
            )}
          </Card>
        </>
      )}

      <StatusSheet
        visible={!!editing}
        title={editing?.applicationId ?? ''}
        subtitle={editing ? `${fullName(editing.firstName, editing.lastName)} • ${editing.university}` : undefined}
        statuses={APPLICATION_STATUSES}
        currentStatus={editing?.status ?? 'PENDING'}
        onClose={() => setEditing(null)}
        onSave={async (status, notes) => {
          if (!editing) return;
          const body: Record<string, string> = { status };
          if (notes) body.notes = notes;
          await patch(`/applications/${editing.id}`, body);
          await load(false);
        }}
        onOpenPdf={
          editing
            ? () => downloadAndSharePdf(`/reports/applications/${editing.id}/pdf`, `${editing.applicationId}.pdf`)
            : undefined
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 28 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  growthRow: { flexDirection: 'row', gap: 12 },
  growthBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  growthNum: { fontSize: 24, fontWeight: '800', color: colors.brand800 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  lastRow: { borderBottomWidth: 0, paddingBottom: 2 },
  rowTitle: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  warnDate: { fontSize: 12.5, fontWeight: '700', color: colors.warn },
  empty: { fontSize: 13, color: colors.muted, paddingVertical: 4 },
  barHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4, gap: 8 },
  barLabel: { fontSize: 12.5, fontWeight: '600', color: colors.inkSoft, flex: 1 },
  barCount: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
});
