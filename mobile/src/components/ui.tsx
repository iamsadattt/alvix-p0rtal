import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { label } from '../lib/format';
import { colors, radius, spacing, statusTone } from '../lib/theme';
import { AnimatedPressable } from './motion';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatusBadge({ value }: { value: string }) {
  const tone = statusTone(value);
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
      <Text style={[styles.badgeText, { color: tone.fg }]}>{label(value)}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}) {
  const off = disabled || loading;
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={off}
      scaleTo={0.96}
      style={[styles.primaryBtn, off && styles.disabledBtn, style]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={17} color="#fff" />}
          <Text style={styles.primaryBtnText}>{title}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

export function OutlineButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  danger,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || loading;
  const fg = danger ? colors.bad : colors.ink;
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={off}
      scaleTo={0.96}
      style={[
        styles.outlineBtn,
        danger && { borderColor: colors.badBorder, backgroundColor: '#fff' },
        off && styles.disabledBtn,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={16} color={fg} />}
          <Text style={[styles.outlineBtnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

export function ProgressBar({
  ratio,
  color = colors.ok,
  height = 8,
}: {
  ratio: number;
  color?: string;
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: clamped,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, widthAnim]);

  const widthInterpolated = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.progressTrack, { height }]}>
      <Animated.View style={[styles.progressFill, { width: widthInterpolated, backgroundColor: color }]} />
    </View>
  );
}

export function StatTile({
  value,
  title,
  icon,
  accent = colors.accent500,
  onPress,
}: {
  value: string | number;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: string;
  onPress?: () => void;
}) {
  return (
    <View style={{ flex: 1, minWidth: '45%' }}>
      <AnimatedPressable
        onPress={onPress}
        disabled={!onPress}
        scaleTo={0.96}
        style={styles.statTile}
      >
        <View style={[styles.statIcon, { backgroundColor: `${accent}18` }]}>
          <Ionicons name={icon} size={18} color={accent} />
        </View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle} numberOfLines={1}>
          {title}
        </Text>
      </AnimatedPressable>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function InfoRow({
  label: fieldLabel,
  value,
  onPress,
}: {
  label: string;
  value?: string | null;
  onPress?: () => void;
}) {
  const display = value && value.trim() ? value : '—';
  const content = (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{fieldLabel}</Text>
      <Text style={[styles.infoValue, onPress && display !== '—' && { color: colors.accent500 }]}>
        {display}
      </Text>
    </View>
  );
  if (onPress && display !== '—') {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }
  return content;
}

export function FilterChips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsRow}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <AnimatedPressable
            key={opt.value || '__all'}
            onPress={() => onChange(opt.value)}
            scaleTo={0.94}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorBox}>
      <Ionicons name="alert-circle" size={17} color={colors.bad} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function LoadingView({ label: text = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.accent500} />
      <Text style={styles.loadingText}>{text}</Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={colors.muted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#0f172a',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  badge: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  primaryBtn: {
    backgroundColor: colors.accent500,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  outlineBtn: {
    backgroundColor: '#fff',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  outlineBtnText: {
    fontWeight: '600',
    fontSize: 13.5,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  progressTrack: {
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  statTile: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    marginTop: 2,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 6,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.ink,
  },
  sectionSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: 12,
  },
  infoLabel: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '500',
    flex: 0.95,
  },
  infoValue: {
    fontSize: 13.5,
    color: colors.ink,
    fontWeight: '600',
    flex: 1.35,
    textAlign: 'right',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
  },
  chipActive: {
    backgroundColor: colors.brand800,
    borderColor: colors.brand800,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  chipTextActive: {
    color: '#fff',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.badBg,
    borderColor: colors.badBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: colors.bad,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.surface,
  },
  loadingText: {
    marginTop: 10,
    color: colors.muted,
    fontSize: 13.5,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  emptySub: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 4,
  },
});
