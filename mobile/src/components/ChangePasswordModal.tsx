import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../lib/theme';
import { AnimatedSheetModal } from './motion';
import { ErrorBanner, PrimaryButton } from './ui';

export function ChangePasswordModal({
  visible,
  minLength,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  minLength: number;
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setErr('');
    }
  }, [visible]);

  async function handleSave() {
    setErr('');
    if (!current || !next) {
      setErr('Please fill in both password fields.');
      return;
    }
    if (next.length < minLength) {
      setErr(`New password must be at least ${minLength} characters.`);
      return;
    }
    if (next !== confirm) {
      setErr('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(current, next);
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Could not update password.');
    } finally {
      setSaving(false);
    }
  }

  const insets = useSafeAreaInsets();
  return (
    <AnimatedSheetModal
      visible={visible}
      onClose={onClose}
      sheetStyle={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 26) }]}
    >
      <View style={styles.handle} />
      <View style={styles.head}>
        <Text style={styles.title}>Change Password</Text>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>
      <Text style={styles.note}>
        Changing your password signs out all mobile sessions so you can sign back in securely.
      </Text>
      <ErrorBanner message={err} />

      <Text style={styles.lbl}>Current password</Text>
      <TextInput
        value={current}
        onChangeText={setCurrent}
        secureTextEntry
        placeholder="••••••••"
        placeholderTextColor={colors.subtle}
        style={styles.input}
      />

      <Text style={styles.lbl}>New password (min {minLength} chars)</Text>
      <TextInput
        value={next}
        onChangeText={setNext}
        secureTextEntry
        placeholder="••••••••"
        placeholderTextColor={colors.subtle}
        style={styles.input}
      />

      <Text style={styles.lbl}>Confirm new password</Text>
      <TextInput
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        placeholder="••••••••"
        placeholderTextColor={colors.subtle}
        style={styles.input}
      />

      <PrimaryButton
        title="Update Password"
        icon="lock-closed-outline"
        loading={saving}
        onPress={handleSave}
        style={{ marginTop: 10 }}
      />
    </AnimatedSheetModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 30, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontSize: 12.5,
    color: colors.muted,
    marginBottom: 14,
    lineHeight: 18,
  },
  lbl: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14.5,
    color: colors.ink,
    marginBottom: 12,
    backgroundColor: colors.surface,
  },
});
