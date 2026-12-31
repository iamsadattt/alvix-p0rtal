import React, { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ApplicantFormModal } from '../../../components/ApplicantFormModal';
import { ApplicationModal } from '../../../components/ApplicationModal';
import { FormField, FormModal, SelectField } from '../../../components/FormModal';
import { ResetPasswordModal } from '../../../components/ResetPasswordModal';
import { StatusSheet } from '../../../components/StatusSheet';
import {
  Card,
  ErrorBanner,
  InfoRow,
  LoadingView,
  OutlineButton,
  PrimaryButton,
  ProgressBar,
  SectionHeader,
  StatusBadge,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { api, del, downloadAndSharePdf, patch, post } from '../../../lib/api';
import {
  DOCUMENT_STATUSES,
  formatDate,
  fullName,
  label,
  money,
  todayIso,
} from '../../../lib/format';
import { colors, spacing } from '../../../lib/theme';
import type {
  Applicant,
  ApplicationItem,
  DocumentItem,
  DocumentStatus,
  PagedResponse,
} from '../../../lib/types';

export default function StaffApplicantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checklistBusy, setChecklistBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [err, setErr] = useState('');

  const [editApplicantOpen, setEditApplicantOpen] = useState(false);
  const [resetPwOpen, setResetPwOpen] = useState(false);

  const [editDoc, setEditDoc] = useState<DocumentItem | null>(null);
  const [newDocOpen, setNewDocOpen] = useState(false);
  const [newDocType, setNewDocType] = useState('');
  const [newDocStatus, setNewDocStatus] = useState<DocumentStatus>('PENDING');
  const [newDocDate, setNewDocDate] = useState('');
  const [newDocNotes, setNewDocNotes] = useState('');
  const [newDocSaving, setNewDocSaving] = useState(false);
  const [newDocErr, setNewDocErr] = useState('');

  const [newAppOpen, setNewAppOpen] = useState(false);
  const [editApp, setEditApp] = useState<ApplicationItem | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!id) return;
      if (isRefresh) setRefreshing(true);
      setErr('');
      try {
        const [a, d, ap] = await Promise.all([
          api<Applicant>(`/applicants/${id}`),
          api<DocumentItem[]>(`/applicants/${id}/documents`),
          api<PagedResponse<ApplicationItem>>(`/applications?applicantId=${id}&limit=100`),
        ]);
        setApplicant(a);
        setDocs(d);
        setApps(ap.items);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load applicant dossier.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  async function addStandardChecklist() {
    if (!id) return;
    setChecklistBusy(true);
    setErr('');
    try {
      const updated = await post<DocumentItem[]>(`/applicants/${id}/documents/checklist`);
      setDocs(updated);
    } catch (e: any) {
      setErr(e?.message || 'Could not add standard checklist.');
    } finally {
      setChecklistBusy(false);
    }
  }

  async function createCustomDocument() {
    if (!id) return;
    setNewDocErr('');
    if (!newDocType.trim()) {
      setNewDocErr('Document type is required.');
      return;
    }
    setNewDocSaving(true);
    try {
      const body: Record<string, unknown> = {
        documentType: newDocType.trim(),
        status: newDocStatus,
      };
      if (newDocDate.trim()) body.receivedDate = newDocDate.trim();
      if (newDocNotes.trim()) body.notes = newDocNotes.trim();
      const created = await post<DocumentItem>(`/applicants/${id}/documents`, body);
      setDocs((prev) => [...prev, created]);
      setNewDocOpen(false);
    } catch (e: any) {
      setNewDocErr(e?.message || 'Could not add document.');
    } finally {
      setNewDocSaving(false);
    }
  }

  async function openDossierPdf() {
    if (!applicant) return;
    setPdfBusy(true);
    setErr('');
    try {
      await downloadAndSharePdf(
        `/reports/applicants/${applicant.id}/pdf`,
        `applicant-${applicant.passportNumber}.pdf`,
      );
    } catch (e: any) {
      setErr(e?.message || 'Could not download dossier PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  if (loading && !applicant) return <LoadingView label="Loading dossier…" />;

  const doneCount = docs.filter((d) => d.status === 'RECEIVED' || d.status === 'VERIFIED').length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <ErrorBanner message={err} />

      {applicant && (
        <>
          <Card>
            <Text style={styles.name}>{fullName(applicant.firstName, applicant.lastName)}</Text>
            <Text style={styles.passport}>Passport {applicant.passportNumber}</Text>
            <View style={styles.actions}>
              <PrimaryButton
                title="Dossier PDF"
                icon="document-text-outline"
                loading={pdfBusy}
                onPress={openDossierPdf}
                style={{ flex: 1 }}
              />
              <OutlineButton
                title="Edit"
                icon="create-outline"
                onPress={() => setEditApplicantOpen(true)}
              />
              <OutlineButton
                title="Password"
                icon="key-outline"
                onPress={() => setResetPwOpen(true)}
              />
            </View>
            {(applicant.phone || applicant.email) && (
              <View style={[styles.actions, { marginTop: 8 }]}>
                {applicant.phone ? (
                  <OutlineButton
                    title="Call"
                    icon="call-outline"
                    onPress={() => void Linking.openURL(`tel:${applicant.phone}`)}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {applicant.email ? (
                  <OutlineButton
                    title="Email"
                    icon="mail-outline"
                    onPress={() => void Linking.openURL(`mailto:${applicant.email}`)}
                    style={{ flex: 1 }}
                  />
                ) : null}
              </View>
            )}
          </Card>

          <Card>
            <SectionHeader
              title="Documents"
              subtitle={`${doneCount} of ${docs.length} ready • Tap any item to edit`}
            />
            <View style={[styles.actions, { marginTop: 0, marginBottom: 12 }]}>
              <OutlineButton
                title="Standard 11"
                icon="list-outline"
                loading={checklistBusy}
                onPress={addStandardChecklist}
                style={{ flex: 1, paddingVertical: 8 }}
              />
              <PrimaryButton
                title="Custom Doc"
                icon="add"
                onPress={() => {
                  setNewDocType('');
                  setNewDocStatus('PENDING');
                  setNewDocDate('');
                  setNewDocNotes('');
                  setNewDocErr('');
                  setNewDocOpen(true);
                }}
                style={{ flex: 1, paddingVertical: 9 }}
              />
            </View>
            <View style={{ marginBottom: 12 }}>
              <ProgressBar
                ratio={docs.length ? doneCount / docs.length : 0}
                color={colors.ok}
                height={8}
              />
            </View>
            {docs.length === 0 ? (
              <Text style={styles.empty}>No documents yet. Tap Standard 11 or Custom Doc above.</Text>
            ) : (
              docs.map((d, idx) => (
                <Pressable
                  key={d.id}
                  onPress={() => setEditDoc(d)}
                  style={[styles.row, idx === docs.length - 1 && styles.lastRow]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{d.documentType}</Text>
                    <Text style={styles.rowSub}>
                      {d.receivedDate ? `Received ${formatDate(d.receivedDate)}` : 'Not received'}
                      {d.notes ? ` • ${d.notes}` : ''}
                    </Text>
                  </View>
                  <StatusBadge value={d.status} />
                </Pressable>
              ))
            )}
          </Card>

          <Card>
            <SectionHeader
              title="Applications"
              subtitle={`${apps.length} linked • Tap to edit`}
              right={
                <PrimaryButton
                  title="Add"
                  icon="add"
                  onPress={() => setNewAppOpen(true)}
                  style={{ paddingVertical: 6, paddingHorizontal: 12 }}
                />
              }
            />
            {apps.length === 0 ? (
              <Text style={styles.empty}>No applications for this student yet.</Text>
            ) : (
              apps.map((a, idx) => (
                <Pressable
                  key={a.id}
                  onPress={() => setEditApp(a)}
                  style={[styles.row, idx === apps.length - 1 && styles.lastRow]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{a.applicationId}</Text>
                    <Text style={styles.rowSub}>
                      {[a.university?.name, a.program?.name, a.intake?.name].filter(Boolean).join(' • ')}
                    </Text>
                  </View>
                  <StatusBadge value={a.status} />
                </Pressable>
              ))
            )}
          </Card>

          <Card>
            <SectionHeader title="Profile & Financial Summary" />
            <InfoRow label="Date of birth" value={formatDate(applicant.dateOfBirth)} />
            <InfoRow label="Gender" value={applicant.gender} />
            <InfoRow label="Nationality" value={applicant.nationality} />
            <InfoRow label="Passport expiry" value={formatDate(applicant.passportExpiryDate)} />
            <InfoRow label="Phone" value={applicant.phone} />
            <InfoRow label="Email" value={applicant.email} />
            <InfoRow label="City" value={applicant.city} />
            <InfoRow label="Country" value={applicant.country} />
            <InfoRow label="Address" value={applicant.address} />
            <InfoRow label="Sponsor" value={applicant.sponsor} />
            <InfoRow label="Reference person" value={applicant.referencePerson} />
            <InfoRow label="Fund (USD)" value={money(applicant.fundUsd)} />
            <InfoRow label="Bank open date" value={formatDate(applicant.bankOpenDate)} />
            <InfoRow label="Bank issue date" value={formatDate(applicant.bankIssueDate)} />
            <InfoRow label="Bank maturity" value={formatDate(applicant.bankMaturity)} />
          </Card>
        </>
      )}

      <ApplicantFormModal
        visible={editApplicantOpen}
        applicant={applicant}
        canDelete={isSuper}
        onClose={() => setEditApplicantOpen(false)}
        onSaved={(updated) => setApplicant(updated)}
        onDeleted={() => {
          router.replace('/(staff)/applicants');
        }}
      />

      <ResetPasswordModal
        visible={resetPwOpen}
        title="Reset Applicant Password"
        subtitle={applicant ? `Passport ${applicant.passportNumber}` : undefined}
        minLength={8}
        onClose={() => setResetPwOpen(false)}
        onSubmit={async (newPassword) => {
          if (!applicant) return;
          await patch(`/applicants/${applicant.id}/password`, { newPassword });
          Alert.alert('Password reset', 'The student can now sign in with the new password.');
        }}
      />

      <FormModal
        visible={newDocOpen}
        title="Add Custom Document"
        error={newDocErr}
        saving={newDocSaving}
        saveLabel="Add Document"
        onClose={() => setNewDocOpen(false)}
        onSave={createCustomDocument}
      >
        <FormField
          label="Document type"
          value={newDocType}
          onChangeText={setNewDocType}
          placeholder="E.G. BIRTH CERTIFICATE"
          autoCapitalize="characters"
          required
        />
        <SelectField
          label="Status"
          value={newDocStatus}
          onChange={(v) => setNewDocStatus(v as DocumentStatus)}
          options={DOCUMENT_STATUSES.map((s) => ({ value: s, label: label(s) }))}
        />
        <FormField
          label="Received date (optional)"
          value={newDocDate}
          onChangeText={setNewDocDate}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
        />
        <FormField label="Notes" value={newDocNotes} onChangeText={setNewDocNotes} multiline />
      </FormModal>

      <StatusSheet
        visible={!!editDoc}
        title={editDoc?.documentType ?? ''}
        subtitle={editDoc?.receivedDate ? `Received ${formatDate(editDoc.receivedDate)}` : 'Not yet received'}
        statuses={DOCUMENT_STATUSES}
        currentStatus={editDoc?.status ?? 'PENDING'}
        currentDate={editDoc?.receivedDate ? formatDate(editDoc.receivedDate) : ''}
        currentNotes={editDoc?.notes}
        showDate
        onClose={() => setEditDoc(null)}
        onSave={async (nextStatus, nextNotes, nextDate) => {
          if (!editDoc) return;
          const body: Record<string, string | null> = {
            status: nextStatus,
            notes: nextNotes || null,
          };
          if (nextDate) body.receivedDate = nextDate;
          else if ((nextStatus === 'RECEIVED' || nextStatus === 'VERIFIED') && !editDoc.receivedDate) {
            body.receivedDate = todayIso();
          } else {
            body.receivedDate = null;
          }
          const updated = await patch<DocumentItem>(`/documents/${editDoc.id}`, body);
          setDocs((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        }}
        onDelete={
          isSuper && editDoc
            ? async () => {
                await del(`/documents/${editDoc.id}`);
                setDocs((prev) => prev.filter((it) => it.id !== editDoc.id));
              }
            : undefined
        }
      />

      <ApplicationModal
        visible={newAppOpen}
        presetApplicantId={applicant?.id}
        canDelete={isSuper}
        onClose={() => setNewAppOpen(false)}
        onSaved={(created) => setApps((prev) => [created, ...prev])}
      />

      <ApplicationModal
        visible={!!editApp}
        application={editApp}
        canDelete={isSuper}
        onClose={() => setEditApp(null)}
        onSaved={(updated) => setApps((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))}
        onDeleted={(deletedId) => setApps((prev) => prev.filter((it) => it.id !== deletedId))}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 32 },
  name: { fontSize: 20, fontWeight: '800', color: colors.ink },
  passport: { fontSize: 13.5, color: colors.muted, fontWeight: '600', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  lastRow: { borderBottomWidth: 0, paddingBottom: 2 },
  rowTitle: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2, lineHeight: 17 },
  empty: { fontSize: 13, color: colors.muted },
});
