import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FadeInView } from '../../components/motion';
import {
  Card,
  ErrorBanner,
  LoadingView,
  OutlineButton,
  PrimaryButton,
  ProgressBar,
  SectionHeader,
  StatTile,
  StatusBadge,
} from '../../components/ui';
import { api, downloadAndSharePdf } from '../../lib/api';
import { daysUntil, formatDate, fullName, urgencyLabel } from '../../lib/format';
import { colors, radius, spacing } from '../../lib/theme';
import type { Applicant, ApplicationItem, DocumentItem, PagedResponse } from '../../lib/types';

export default function ApplicantHomeScreen() {
  const [me, setMe] = useState<Applicant | null>(null);
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErr('');
    try {
      const profile = await api<Applicant>('/applicants/me');
      setMe(profile);
      const [docList, appRes] = await Promise.all([
        api<DocumentItem[]>(`/applicants/${profile.id}/documents`),
        api<PagedResponse<ApplicationItem>>('/applications?limit=100'),
      ]);
      setDocs(docList);
      setApps(appRes.items);
    } catch (e: any) {
      setErr(e?.message || 'Failed to load your portal.');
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

  async function openDossier() {
    if (!me) return;
    setPdfBusy(true);
    setErr('');
    try {
      await downloadAndSharePdf('/reports/me/pdf', `applicant-${me.passportNumber}.pdf`);
    } catch (e: any) {
      setErr(e?.message || 'Could not download dossier PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  if (loading && !me) return <LoadingView label="Loading your dashboard…" />;

  const doneCount = docs.filter((d) => d.status === 'RECEIVED' || d.status === 'VERIFIED').length;
  const docRatio = docs.length ? doneCount / docs.length : 0;
  const passportDays = daysUntil(me?.passportExpiryDate);
  const bankDays = daysUntil(me?.bankMaturity);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />

      {me && (
        <FadeInView duration={360} offsetY={16} scaleFrom={0.97}>
          <LinearGradient colors={[colors.brand900, colors.brand700]} style={styles.hero}>
            <Text style={styles.heroGreeting}>Welcome back,</Text>
            <Text style={styles.heroName}>{fullName(me.firstName, me.lastName)}</Text>
            <View style={styles.heroMeta}>
              <Ionicons name="card-outline" size={14} color="#bfdbfe" />
              <Text style={styles.heroMetaText}>Passport {me.passportNumber}</Text>
            </View>
            <View style={styles.heroBtns}>
              <PrimaryButton
                title="Dossier PDF"
                icon="document-text-outline"
                loading={pdfBusy}
                onPress={openDossier}
                style={{ flex: 1 }}
              />
              <OutlineButton
                title="Documents"
                icon="checkmark-done-outline"
                onPress={() => router.push('/(applicant)/documents')}
                style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.95)' }}
              />
            </View>
          </LinearGradient>
        </FadeInView>
      )}

      <FadeInView delay={90} offsetY={12} style={styles.statsRow}>
        <StatTile
          value={apps.length}
          title="Applications"
          icon="layers-outline"
          accent={colors.accent500}
          onPress={() => router.push('/(applicant)/applications')}
        />
        <StatTile
          value={`${doneCount}/${docs.length}`}
          title="Docs ready"
          icon="checkmark-done-outline"
          accent={colors.ok}
          onPress={() => router.push('/(applicant)/documents')}
        />
      </FadeInView>

      {passportDays !== null && passportDays <= 180 && (
        <Card style={styles.alertWarn}>
          <View style={styles.alertRow}>
            <Ionicons name="warning-outline" size={20} color={colors.warn} />
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Passport Expiry Reminder</Text>
              <Text style={styles.alertText}>
                Expires {formatDate(me?.passportExpiryDate)} ({urgencyLabel(me?.passportExpiryDate)}).
              </Text>
            </View>
          </View>
        </Card>
      )}

      {bankDays !== null && bankDays <= 30 && (
        <Card style={styles.alertWarn}>
          <View style={styles.alertRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.warn} />
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>Bank Maturity Reminder</Text>
              <Text style={styles.alertText}>
                Matures {formatDate(me?.bankMaturity)} ({urgencyLabel(me?.bankMaturity)}).
              </Text>
            </View>
          </View>
        </Card>
      )}

      <Card>
        <SectionHeader
          title="Document Progress"
          subtitle={`${doneCount} of ${docs.length} received or verified`}
          right={
            <Text style={styles.pct}>{docs.length ? `${Math.round(docRatio * 100)}%` : '0%'}</Text>
          }
        />
        <ProgressBar ratio={docRatio} color={colors.ok} height={10} />
      </Card>

      <SectionHeader
        title="Recent Applications"
        subtitle={apps.length ? `${apps.length} total` : 'No applications yet'}
      />

      {apps.length === 0 ? (
        <Card>
          <Text style={styles.muted}>
            Your counselor has not submitted any university applications yet.
          </Text>
        </Card>
      ) : (
        apps.slice(0, 3).map((app) => (
          <Card key={app.id}>
            <View style={styles.appHead}>
              <Text style={styles.appId}>{app.applicationId}</Text>
              <StatusBadge value={app.status} />
            </View>
            <Text style={styles.uni}>{app.university?.name ?? '—'}</Text>
            <Text style={styles.muted}>
              {[app.program?.name, app.major?.name, app.intake?.name].filter(Boolean).join(' • ')}
            </Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 28 },
  hero: {
    borderRadius: 20,
    padding: 20,
    marginBottom: spacing.md,
  },
  heroGreeting: { color: '#bfdbfe', fontSize: 13, fontWeight: '500' },
  heroName: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  heroMetaText: { color: '#e2e8f0', fontSize: 13, fontWeight: '600' },
  heroBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  alertWarn: {
    backgroundColor: colors.warnBg,
    borderColor: colors.warnBorder,
    paddingVertical: 12,
  },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertTitle: { fontSize: 13.5, fontWeight: '700', color: '#92400e' },
  alertText: { fontSize: 12.5, color: '#92400e', marginTop: 2 },
  pct: { fontSize: 15, fontWeight: '800', color: colors.ok },
  appHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  appId: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  uni: { fontSize: 15, fontWeight: '700', color: colors.brand800, marginBottom: 2 },
  muted: { fontSize: 12.5, color: colors.muted, lineHeight: 18 },
});
