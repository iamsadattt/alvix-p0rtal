import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { del, patch, post } from '../lib/api';
import { formatDate } from '../lib/format';
import type { Applicant } from '../lib/types';
import { FormField, FormModal, FormSection } from './FormModal';

interface Props {
  visible: boolean;
  applicant?: Applicant | null;
  canDelete?: boolean;
  onClose: () => void;
  onSaved: (applicant: Applicant) => void;
  onDeleted?: (id: string) => void;
}

const emptyForm = () => ({
  passportNumber: '',
  password: '',
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  nationality: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  country: '',
  passportExpiryDate: '',
  sponsor: '',
  referencePerson: '',
  fundUsd: '',
  bankOpenDate: '',
  bankIssueDate: '',
  bankMaturity: '',
});

export function ApplicantFormModal({ visible, applicant, canDelete, onClose, onSaved, onDeleted }: Props) {
  const isEdit = !!applicant;
  const [f, setF] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErr('');
    if (applicant) {
      setF({
        passportNumber: applicant.passportNumber ?? '',
        password: '',
        firstName: applicant.firstName ?? '',
        lastName: applicant.lastName ?? '',
        dateOfBirth: formatDate(applicant.dateOfBirth) === '—' ? '' : formatDate(applicant.dateOfBirth),
        gender: applicant.gender ?? '',
        nationality: applicant.nationality ?? '',
        phone: applicant.phone ?? '',
        email: applicant.email ?? '',
        address: applicant.address ?? '',
        city: applicant.city ?? '',
        country: applicant.country ?? '',
        passportExpiryDate:
          formatDate(applicant.passportExpiryDate) === '—' ? '' : formatDate(applicant.passportExpiryDate),
        sponsor: applicant.sponsor ?? '',
        referencePerson: applicant.referencePerson ?? '',
        fundUsd: applicant.fundUsd ?? '',
        bankOpenDate: formatDate(applicant.bankOpenDate) === '—' ? '' : formatDate(applicant.bankOpenDate),
        bankIssueDate: formatDate(applicant.bankIssueDate) === '—' ? '' : formatDate(applicant.bankIssueDate),
        bankMaturity: formatDate(applicant.bankMaturity) === '—' ? '' : formatDate(applicant.bankMaturity),
      });
    } else {
      setF(emptyForm());
    }
  }, [visible, applicant]);

  const set = (key: keyof ReturnType<typeof emptyForm>) => (val: string) =>
    setF((prev) => ({ ...prev, [key]: val }));

  async function handleSave() {
    setErr('');
    if (!f.passportNumber.trim() || !f.firstName.trim()) {
      setErr('Passport number and first name are required.');
      return;
    }
    if (!isEdit && f.password.length < 8) {
      setErr('Initial password must be at least 8 characters.');
      return;
    }
    let fundUsd: number | null | undefined;
    if (f.fundUsd.trim() !== '') {
      const n = Number(f.fundUsd.trim());
      if (Number.isNaN(n) || n < 0) {
        setErr('Fund (USD) must be a valid non-negative number.');
        return;
      }
      fundUsd = Number(n.toFixed(2));
    } else if (isEdit) {
      fundUsd = null;
    }

    const opt = (v: string) => {
      const t = v.trim();
      return t ? t : isEdit ? null : undefined;
    };

    const payload: Record<string, unknown> = {
      passportNumber: f.passportNumber.trim().toUpperCase(),
      firstName: f.firstName.trim(),
      lastName: opt(f.lastName),
      dateOfBirth: opt(f.dateOfBirth),
      gender: opt(f.gender),
      nationality: opt(f.nationality),
      phone: opt(f.phone),
      email: opt(f.email),
      address: opt(f.address),
      city: opt(f.city),
      country: opt(f.country),
      passportExpiryDate: opt(f.passportExpiryDate),
      sponsor: opt(f.sponsor),
      referencePerson: opt(f.referencePerson),
      bankOpenDate: opt(f.bankOpenDate),
      bankIssueDate: opt(f.bankIssueDate),
      bankMaturity: opt(f.bankMaturity),
    };
    if (fundUsd !== undefined) payload.fundUsd = fundUsd;
    if (!isEdit) payload.password = f.password;

    setSaving(true);
    try {
      const saved = isEdit
        ? await patch<Applicant>(`/applicants/${applicant!.id}`, payload)
        : await post<Applicant>('/applicants', payload);
      onSaved(saved);
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Failed to save applicant.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    if (!applicant) return;
    Alert.alert(
      'Delete applicant?',
      `Delete ${applicant.firstName} (${applicant.passportNumber})? This is blocked if applications exist.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            setErr('');
            try {
              await del(`/applicants/${applicant.id}`);
              onDeleted?.(applicant.id);
              onClose();
            } catch (e: any) {
              setErr(e?.message || 'Could not delete applicant.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  return (
    <FormModal
      visible={visible}
      title={isEdit ? 'Edit Applicant' : 'New Applicant'}
      subtitle={isEdit ? `Passport ${applicant?.passportNumber}` : 'Register a student account'}
      error={err}
      saving={saving}
      saveLabel={isEdit ? 'Save Changes' : 'Create Applicant'}
      onClose={onClose}
      onSave={handleSave}
      onDelete={isEdit && canDelete ? handleDelete : undefined}
    >
      <FormSection title="Login & Identity" />
      <FormField
        label="Passport number"
        value={f.passportNumber}
        onChangeText={(t) => set('passportNumber')(t.toUpperCase())}
        autoCapitalize="characters"
        placeholder="E.G. A12345678"
        required
      />
      {!isEdit && (
        <FormField
          label="Initial password (min 8 chars)"
          value={f.password}
          onChangeText={set('password')}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Assigned student password"
          required
        />
      )}
      <FormField label="First name" value={f.firstName} onChangeText={set('firstName')} required />
      <FormField label="Last name" value={f.lastName} onChangeText={set('lastName')} />
      <FormField
        label="Date of birth"
        value={f.dateOfBirth}
        onChangeText={set('dateOfBirth')}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <FormField
        label="Passport expiry date"
        value={f.passportExpiryDate}
        onChangeText={set('passportExpiryDate')}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <FormField label="Gender" value={f.gender} onChangeText={set('gender')} placeholder="MALE / FEMALE" />
      <FormField label="Nationality" value={f.nationality} onChangeText={set('nationality')} />

      <FormSection title="Contact & Address" />
      <FormField label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <FormField
        label="Email"
        value={f.email}
        onChangeText={set('email')}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <FormField label="City" value={f.city} onChangeText={set('city')} />
      <FormField label="Country" value={f.country} onChangeText={set('country')} />
      <FormField label="Address" value={f.address} onChangeText={set('address')} multiline />

      <FormSection title="Financial & Sponsor" />
      <FormField label="Sponsor" value={f.sponsor} onChangeText={set('sponsor')} />
      <FormField label="Reference person" value={f.referencePerson} onChangeText={set('referencePerson')} />
      <FormField
        label="Fund (USD)"
        value={f.fundUsd}
        onChangeText={set('fundUsd')}
        keyboardType="decimal-pad"
        placeholder="20000.00"
      />
      <FormField
        label="Bank open date"
        value={f.bankOpenDate}
        onChangeText={set('bankOpenDate')}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <FormField
        label="Bank issue date"
        value={f.bankIssueDate}
        onChangeText={set('bankIssueDate')}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <FormField
        label="Bank maturity date"
        value={f.bankMaturity}
        onChangeText={set('bankMaturity')}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
    </FormModal>
  );
}
