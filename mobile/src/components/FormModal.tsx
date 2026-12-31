import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../lib/theme';
import { AnimatedSheetModal } from './motion';
import { ErrorBanner, OutlineButton, PrimaryButton } from './ui';

export function FormModal({
  visible,
  title,
  subtitle,
  error,
  saving,
  saveLabel = 'Save',
  onClose,
  onSave,
  onDelete,
  deleteLabel = 'Delete',
  extraFooter,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  error?: string;
  saving?: boolean;
  saveLabel?: string;
  onClose: () => void;
  onSave: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  extraFooter?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <AnimatedSheetModal
      visible={visible}
      onClose={onClose}
      sheetStyle={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}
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

      <ScrollView
        style={styles.body}
        contentContainerStyle={{ paddingBottom: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? <ErrorBanner message={error} /> : null}
        {children}
      </ScrollView>

      <View style={styles.footer}>
        {onDelete ? (
          <OutlineButton
            title={deleteLabel}
            icon="trash-outline"
            danger
            disabled={saving}
            onPress={onDelete}
          />
        ) : null}
        {extraFooter}
        <PrimaryButton
          title={saveLabel}
          icon="checkmark"
          loading={saving}
          onPress={onSave}
          style={{ flex: 1 }}
        />
      </View>
    </AnimatedSheetModal>
  );
}

export function FormSection({ title }: { title: string }) {
  return <Text style={styles.section}>{title}</Text>;
}

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  required,
  multiline,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'sentences',
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  hint?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.lbl}>
        {label}
        {required ? <Text style={{ color: colors.bad }}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCapitalize === 'none' || secureTextEntry ? false : undefined}
        style={[styles.input, multiline && styles.textarea]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function ToggleField({
  label,
  description,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.hint}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.accent400 }}
        thumbColor={value ? colors.accent600 : '#fff'}
      />
    </View>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  required,
  allowClear,
  disabled,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  required?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(term) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(term)),
    );
  }, [options, q]);

  return (
    <View style={styles.field}>
      <Text style={styles.lbl}>
        {label}
        {required ? <Text style={{ color: colors.bad }}> *</Text> : null}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => {
          setQ('');
          setOpen(true);
        }}
        style={[styles.selectBox, disabled && { opacity: 0.55 }]}
      >
        <Text style={[styles.selectText, !current && { color: colors.subtle }]} numberOfLines={1}>
          {current ? current.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>

      <AnimatedSheetModal
        visible={open}
        onClose={() => setOpen(false)}
        centered
        sheetStyle={styles.pickerCard}
      >
        <View style={styles.head}>
          <Text style={styles.title}>{label}</Text>
          <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={colors.muted} />
          </Pressable>
        </View>
        {options.length > 6 && (
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search options…"
            placeholderTextColor={colors.subtle}
            style={[styles.input, { marginBottom: 10 }]}
          />
        )}
        <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
          {allowClear && (
            <Pressable
              onPress={() => {
                onChange('');
                setOpen(false);
              }}
              style={styles.pickerItem}
            >
              <Text style={[styles.pickerLabel, { color: colors.muted }]}>All / Clear</Text>
            </Pressable>
          )}
          {filtered.length === 0 ? (
            <Text style={[styles.hint, { paddingVertical: 14, textAlign: 'center' }]}>
              No matching options.
            </Text>
          ) : (
            filtered.map((opt) => {
              const selected = opt.value === value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  style={[styles.pickerItem, selected && styles.pickerItemSelected]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerLabel, selected && { color: colors.accent600 }]}>
                      {opt.label}
                    </Text>
                    {opt.subtitle ? <Text style={styles.hint}>{opt.subtitle}</Text> : null}
                  </View>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent500} />
                  ) : null}
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </AnimatedSheetModal>
    </View>
  );
}

export function MultiSelectField({
  label,
  values,
  options,
  onChange,
}: {
  label: string;
  values: string[];
  options: SelectOption[];
  onChange: (next: string[]) => void;
}) {
  function toggle(val: string) {
    if (values.includes(val)) onChange(values.filter((v) => v !== val));
    else onChange([...values, val]);
  }
  return (
    <View style={styles.field}>
      <Text style={styles.lbl}>
        {label} ({values.length} selected)
      </Text>
      <View style={styles.multiBox}>
        {options.length === 0 ? (
          <Text style={styles.hint}>No items available yet.</Text>
        ) : (
          options.map((opt) => {
            const checked = values.includes(opt.value);
            return (
              <Pressable
                key={opt.value}
                onPress={() => toggle(opt.value)}
                style={[styles.multiItem, checked && styles.multiItemChecked]}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={checked ? colors.accent500 : colors.muted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickerLabel, checked && { color: colors.accent600 }]}>
                    {opt.label}
                  </Text>
                  {opt.subtitle ? <Text style={styles.hint}>{opt.subtitle}</Text> : null}
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 30, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: 10,
    maxHeight: '92%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flexShrink: 1 },
  footer: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  section: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.brand800,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  field: { marginBottom: 12 },
  lbl: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  textarea: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 11.5,
    color: colors.muted,
    marginTop: 3,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    marginBottom: 6,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: colors.surface,
    gap: 8,
  },
  selectText: { fontSize: 14.5, color: colors.ink, flex: 1 },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 30, 0.58)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: 8,
  },
  pickerItemSelected: {
    backgroundColor: colors.accentSoft,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  multiBox: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 6,
    backgroundColor: colors.surface,
    gap: 4,
  },
  multiItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
  },
  multiItemChecked: {
    backgroundColor: colors.accentSoft,
  },
});
