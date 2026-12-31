import React, { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChangePasswordModal } from '../../components/ChangePasswordModal';
import {
  Card,
  ErrorBanner,
  InfoRow,
  LoadingView,
  OutlineButton,
  PrimaryButton,
  SectionHeader,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, downloadAndSharePdf } from '../../lib/api';
import { formatDate, fullName, money } from '../../lib/format';
import { colors, spacing } from '../../lib/theme';
import type { Applicant } from '../../lib/types';

export default function ApplicantProfileScreen() {
  const { apiUrl, logout, changePassword } = useAuth();
  const [me, setMe] = useState<Applicant | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErr('');
    try {
      setMe(await api<Applicant>('/applicants/me'));
    } catch (e: any) {
      setErr(e?.message || 'Failed to load profile.');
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

  function confirmLogout() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  if (loading && !me) return <LoadingView label="Loading profile…" />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />

      {me && (
        <>
          <Card>
            <Text style={styles.name}>{fullName(me.firstName, me.lastName)}</Text>
            <Text style={styles.passport}>Passport {me.passportNumber}</Text>
            <PrimaryButton
              title="Download / Share Dossier PDF"
              icon="document-text-outline"
              loading={pdfBusy}
              onPress={openDossier}
              style={{ marginTop: 14 }}
            />
          </Card>

          <Card>
            <SectionHeader title="Personal & Passport" />
            <InfoRow label="Date of birth" value={formatDate(me.dateOfBirth)} />
            <InfoRow label="Gender" value={me.gender} />
            <InfoRow label="Nationality" value={me.nationality} />
            <InfoRow label="Passport expiry" value={formatDate(me.passportExpiryDate)} />
          </Card>

          <Card>
            <SectionHeader title="Contact & Address" />
            <InfoRow label="Phone" value={me.phone} />
            <InfoRow label="Email" value={me.email} />
            <InfoRow label="City" value={me.city} />
            <InfoRow label="Country" value={me.country} />
            <InfoRow label="Address" value={me.address} />
          </Card>

          <Card>
            <SectionHeader title="Financial & Sponsor" />
            <InfoRow label="Sponsor" value={me.sponsor} />
            <InfoRow label="Reference person" value={me.referencePerson} />
            <InfoRow label="Fund (USD)" value={money(me.fundUsd)} />
            <InfoRow label="Bank open date" value={formatDate(me.bankOpenDate)} />
            <InfoRow label="Bank issue date" value={formatDate(me.bankIssueDate)} />
            <InfoRow label="Bank maturity" value={formatDate(me.bankMaturity)} />
          </Card>
        </>
      )}

      <Card>
        <SectionHeader title="Account & Security" subtitle={`API: ${apiUrl}`} />
        <OutlineButton
          title="Change Password"
          icon="lock-closed-outline"
          onPress={() => setPwOpen(true)}
          style={{ marginBottom: 10 }}
        />
        <OutlineButton
          title="Sign Out"
          icon="log-out-outline"
          danger
          onPress={confirmLogout}
        />
      </Card>

      <ChangePasswordModal
        visible={pwOpen}
        minLength={8}
        onClose={() => setPwOpen(false)}
        onSubmit={changePassword}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 32 },
  name: { fontSize: 20, fontWeight: '800', color: colors.ink },
  passport: { fontSize: 13.5, color: colors.muted, marginTop: 3, fontWeight: '600' },
});
