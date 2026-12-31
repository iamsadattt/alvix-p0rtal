import React, { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { api, del, downloadAndSharePdf, patch, post } from '../lib/api';
import { APPLICATION_STATUSES, formatDate, fullName, label, todayIso } from '../lib/format';
import type {
  Applicant,
  ApplicationItem,
  ApplicationStatus,
  Intake,
  Major,
  PagedResponse,
  University,
} from '../lib/types';
import { FormField, FormModal, SelectField } from './FormModal';
import { OutlineButton } from './ui';

interface Props {
  visible: boolean;
  application?: ApplicationItem | null;
  presetApplicantId?: string;
  canDelete?: boolean;
  onClose: () => void;
  onSaved: (app: ApplicationItem) => void;
  onDeleted?: (id: string) => void;
}

export function ApplicationModal({
  visible,
  application,
  presetApplicantId,
  canDelete,
  onClose,
  onSaved,
  onDeleted,
}: Props) {
  const isEdit = !!application;
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);

  const [applicantId, setApplicantId] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [programId, setProgramId] = useState('');
  const [majorId, setMajorId] = useState('');
  const [intakeId, setIntakeId] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('PENDING');
  const [applicationDate, setApplicationDate] = useState('');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErr('');
    if (application) {
      setApplicantId(application.applicantId);
      setUniversityId(application.universityId);
      setProgramId(application.programId);
      setMajorId(application.majorId);
      setIntakeId(application.intakeId);
      setApplicationId(application.applicationId);
      setStatus(application.status);
      setApplicationDate(
        formatDate(application.applicationDate) === '—' ? '' : formatDate(application.applicationDate),
      );
      setNotes(application.notes ?? '');
    } else {
      setApplicantId(presetApplicantId ?? '');
      setUniversityId('');
      setProgramId('');
      setMajorId('');
      setIntakeId('');
      setApplicationId('');
      setStatus('PENDING');
      setApplicationDate(todayIso());
      setNotes('');
    }

    Promise.all([
      presetApplicantId || isEdit
        ? Promise.resolve({ items: [] as Applicant[] })
        : api<PagedResponse<Applicant>>('/applicants?limit=200'),
      api<PagedResponse<University>>('/universities?limit=200'),
      api<PagedResponse<Major>>('/majors?limit=200'),
      api<PagedResponse<Intake>>('/intakes?limit=200'),
    ])
      .then(([ap, uni, maj, intk]) => {
        setApplicants(ap.items);
        setUniversities(uni.items);
        setMajors(maj.items);
        setIntakes(intk.items);
      })
      .catch((e: any) => setErr(e?.message || 'Failed to load lookup options.'));
  }, [visible, application, presetApplicantId, isEdit]);

  const selectedUni = universities.find((u) => u.id === universityId);
  const programOptions = useMemo(() => {
    const list = selectedUni?.programs ?? [];
    return list
      .filter((p) => p.isActive || p.id === application?.programId)
      .map((p) => ({
        value: p.id,
        label: p.name,
        subtitle: [p.visaType, p.duration].filter(Boolean).join(' • ') || undefined,
      }));
  }, [selectedUni, application?.programId]);

  async function handleSave() {
    setErr('');
    if (!isEdit && !applicantId) {
      setErr('Please select an applicant.');
      return;
    }
    if (!universityId || !programId || !majorId || !intakeId) {
      setErr('University, program, major, and intake are required.');
      return;
    }
    setSaving(true);
    try {
      let saved: ApplicationItem;
      if (isEdit) {
        saved = await patch<ApplicationItem>(`/applications/${application!.id}`, {
          applicationId: applicationId.trim() || undefined,
          universityId,
          programId,
          majorId,
          intakeId,
          status,
          applicationDate: applicationDate.trim() || null,
          notes: notes.trim() || null,
        });
      } else {
        const body: Record<string, unknown> = {
          applicantId,
          universityId,
          programId,
          majorId,
          intakeId,
          status,
        };
        if (applicationId.trim()) body.applicationId = applicationId.trim();
        if (applicationDate.trim()) body.applicationDate = applicationDate.trim();
        if (notes.trim()) body.notes = notes.trim();
        saved = await post<ApplicationItem>('/applications', body);
      }
      onSaved(saved);
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Failed to save application.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    if (!application) return;
    Alert.alert('Delete application?', `Permanently delete ${application.applicationId}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setErr('');
          try {
            await del(`/applications/${application.id}`);
            onDeleted?.(application.id);
            onClose();
          } catch (e: any) {
            setErr(e?.message || 'Could not delete application.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  async function openPdf() {
    if (!application) return;
    setPdfBusy(true);
    setErr('');
    try {
      await downloadAndSharePdf(
        `/reports/applications/${application.id}/pdf`,
        `${application.applicationId}.pdf`,
      );
    } catch (e: any) {
      setErr(e?.message || 'Could not download PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <FormModal
      visible={visible}
      title={isEdit ? `Edit ${application?.applicationId}` : 'New Application'}
      subtitle={
        isEdit
          ? fullName(application?.applicant?.firstName, application?.applicant?.lastName)
          : 'Creates a tracked university/visa application'
      }
      error={err}
      saving={saving}
      saveLabel={isEdit ? 'Save' : 'Create'}
      onClose={onClose}
      onSave={handleSave}
      onDelete={isEdit && canDelete ? handleDelete : undefined}
      extraFooter={
        isEdit ? (
          <OutlineButton
            title="PDF"
            icon="document-text-outline"
            loading={pdfBusy}
            onPress={openPdf}
          />
        ) : undefined
      }
    >
      {!isEdit && !presetApplicantId && (
        <SelectField
          label="Applicant"
          value={applicantId}
          onChange={setApplicantId}
          required
          placeholder="Choose student…"
          options={applicants.map((a) => ({
            value: a.id,
            label: fullName(a.firstName, a.lastName),
            subtitle: a.passportNumber,
          }))}
        />
      )}

      <SelectField
        label="University"
        value={universityId}
        onChange={(next) => {
          setUniversityId(next);
          setProgramId('');
        }}
        required
        placeholder="Choose university…"
        options={universities
          .filter((u) => u.isActive || u.id === application?.universityId)
          .map((u) => ({
            value: u.id,
            label: u.name,
            subtitle: u.area?.name,
          }))}
      />

      <SelectField
        label="Program"
        value={programId}
        onChange={setProgramId}
        required
        disabled={!universityId}
        placeholder={
          !universityId
            ? 'Select a university first'
            : programOptions.length === 0
              ? 'No programs assigned to this university'
              : 'Choose program…'
        }
        options={programOptions}
      />

      <SelectField
        label="Major"
        value={majorId}
        onChange={setMajorId}
        required
        placeholder="Choose major…"
        options={majors
          .filter((m) => m.isActive || m.id === application?.majorId)
          .map((m) => ({ value: m.id, label: m.name }))}
      />

      <SelectField
        label="Intake"
        value={intakeId}
        onChange={setIntakeId}
        required
        placeholder="Choose intake…"
        options={intakes
          .filter((i) => i.isActive || i.id === application?.intakeId)
          .map((i) => ({ value: i.id, label: i.name }))}
      />

      <SelectField
        label="Status"
        value={status}
        onChange={(v) => setStatus(v as ApplicationStatus)}
        required
        options={APPLICATION_STATUSES.map((s) => ({ value: s, label: label(s) }))}
      />

      <FormField
        label="Application ID (optional)"
        value={applicationId}
        onChangeText={(t) => setApplicationId(t.toUpperCase())}
        autoCapitalize="characters"
        placeholder="Leave blank to auto-generate"
      />

      <FormField
        label="Application date"
        value={applicationDate}
        onChangeText={setApplicationDate}
        autoCapitalize="none"
        placeholder="YYYY-MM-DD"
      />

      <FormField
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="Optional notes…"
      />
    </FormModal>
  );
}
