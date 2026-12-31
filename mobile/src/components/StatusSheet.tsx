import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { label } from '../lib/format';
import { colors, radius, spacing, statusTone } from '../lib/theme';
import { AnimatedSheetModal } from './motion';
import { ErrorBanner, OutlineButton, PrimaryButton } from './ui';

export function StatusSheet({
  visible,
  title,
  subtitle,
  statuses,
  currentStatus,
  currentDate,
  currentNotes,
  showDate,
  onClose,
  onSave,
  onDelete,
  onOpenPdf,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  statuses: string[];
  currentStatus: string;
  currentDate?: string | null;
  currentNotes?: string | null;
  showDate?: boolean;
  onClose: () => void;
  onSave: (status: string, notes: string, receivedDate?: string) => Promise<void>;
  onDelete?: () => Promise<void>;
  onOpenPdf?: () => Promise<void>;
}) {
  const [selected, setSelected] = useState(currentStatus);
  const [date, setDate] = useState(currentDate ?? '');
  const [notes, setNotes] = useState(currentNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (visible) {
      setSelected(currentStatus);
      setDate(currentDate ?? '');
      setNotes(currentNotes ?? '');
      setErr('');
    }
  }, [visible, currentStatus, currentDate, currentNotes]);

  async function handleSave() {
    setErr('');
    setSaving(true);
    try {
      await onSave(selected, notes.trim(), showDate ? date.trim() : undefined);
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    setErr('');
    setSaving(true);
    try {
      await onDelete();
      onClose();
    } catch (e: any) {
      setErr(e?.message || 'Failed to delete item.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePdf() {
    if (!onOpenPdf) return;
    setErr('');
    setPdfLoading(true);
    try {
      await onOpenPdf();
    } catch (e: any) {
      setErr(e?.message || 'Failed to open PDF.');
    } finally {
      setPdfLoading(false);
    }
  }

  const insets = useSafeAreaInsets();
  return (
    <AnimatedSheetModal
      visible={visible}
      onClose={onClose}
      sheetStyle={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}
    >
      <View style={styles.handle} />
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>

      <ScrollView style={{ maxHeight: 380 }} keyboardShouldPersistTaps="handled">
        <ErrorBanner message={err} />
        <Text style={styles.lbl}>Status</Text>
        <View style={styles.grid}>
          {statuses.map((st) => {
            const active = st === selected;
            const tone = statusTone(st);
            return (
              <Pressable
                key={st}
                onPress={() => setSelected(st)}
                style={[
                  styles.opt,
                  active && { backgroundColor: tone.bg, borderColor: tone.fg },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: tone.fg }]} />
                <Text style={[styles.optText, active && { color: tone.fg, fontWeight: '700' }]}>
                  {label(st)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {showDate && (
          <>
            <Text style={[styles.lbl, { marginTop: 14 }]}>Received date (YYYY-MM-DD)</Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.subtle}
              autoCapitalize="none"
              style={styles.dateInput}
            />
          </>
        )}

        <Text style={[styles.lbl, { marginTop: 14 }]}>Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional counselor notes…"
          placeholderTextColor={colors.subtle}
          multiline
          numberOfLines={3}
          style={styles.textarea}
        />
      </ScrollView>

      <View style={styles.footer}>
        {onDelete && (
          <OutlineButton
            title="Delete"
            icon="trash-outline"
            danger
            disabled={saving}
            onPress={handleDelete}
          />
        )}
        {onOpenPdf && (
          <OutlineButton
            title="PDF"
            icon="document-text-outline"
            loading={pdfLoading}
            onPress={handlePdf}
            style={{ minWidth: 96 }}
          />
        )}
        <PrimaryButton
          title="Save Update"
          icon="checkmark"
          loading={saving}
          onPress={handleSave}
          style={{ flex: 1 }}
        />
      </View>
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
    paddingBottom: 28,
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
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  sub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lbl: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  optText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  textarea: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  dateInput: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
});
