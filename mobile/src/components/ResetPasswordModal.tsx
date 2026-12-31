import React, { useEffect, useState } from 'react';
import { FormField, FormModal } from './FormModal';

export function ResetPasswordModal({
  visible,
  title,
  subtitle,
  minLength,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  minLength: number;
  onClose: () => void;
  onSubmit: (newPassword: string) => Promise<void>;
}) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (visible) {
      setPw('');
      setConfirm('');
      setErr('');
    }
  }, [visible]);

  async function handleSave() {
    setErr('');
    if (pw.length < minLength) {
      setErr(`Password must be at least ${minLength} characters.`);
      return;
    }
    if (pw !== confirm) {
      setErr('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(pw);
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Failed to reset password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormModal
      visible={visible}
      title={title}
      subtitle={subtitle}
      error={err}
      saving={saving}
      saveLabel="Reset Password"
      onClose={onClose}
      onSave={handleSave}
    >
      <FormField
        label={`New password (min ${minLength} chars)`}
        value={pw}
        onChangeText={setPw}
        secureTextEntry
        autoCapitalize="none"
        placeholder="Enter new password"
        required
      />
      <FormField
        label="Confirm new password"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoCapitalize="none"
        placeholder="Re-enter password"
        required
      />
    </FormModal>
  );
}
