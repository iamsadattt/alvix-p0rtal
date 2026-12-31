import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedPressable, FadeInView } from '../../components/motion';
import { Card, SectionHeader } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { colors, radius, spacing } from '../../lib/theme';

interface MenuItem {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route:
    | '/(staff)/universities'
    | '/(staff)/programs'
    | '/(staff)/majors'
    | '/(staff)/areas'
    | '/(staff)/intakes'
    | '/(staff)/users';
}

const MASTER_ITEMS: MenuItem[] = [
  {
    title: 'Universities',
    subtitle: 'Manage institutions, locations & offered programs',
    icon: 'school-outline',
    color: colors.accent500,
    route: '/(staff)/universities',
  },
  {
    title: 'Degree Programs',
    subtitle: 'Visa types (D-2, D-4), durations & status',
    icon: 'ribbon-outline',
    color: colors.purple,
    route: '/(staff)/programs',
  },
  {
    title: 'Majors',
    subtitle: 'Academic specializations & fields of study',
    icon: 'book-outline',
    color: colors.sky,
    route: '/(staff)/majors',
  },
  {
    title: 'Geographic Areas',
    subtitle: 'Provinces, regions & destination countries',
    icon: 'location-outline',
    color: colors.ok,
    route: '/(staff)/areas',
  },
  {
    title: 'Admission Intakes',
    subtitle: 'Intake terms like SEPTEMBER-2026',
    icon: 'calendar-outline',
    color: colors.warn,
    route: '/(staff)/intakes',
  },
];

export default function StaffManageScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <SectionHeader
        title="Academic Master Data"
        subtitle={
          isSuper
            ? 'Create, edit, toggle active status, or delete records'
            : 'Create, edit, and toggle active status (Super Admin deletes)'
        }
      />
      <FadeInView delay={0} offsetY={12}>
        <Card style={styles.listCard}>
          {MASTER_ITEMS.map((item, idx) => (
            <FadeInView key={item.route} delay={40 + idx * 45} offsetY={10}>
              <AnimatedPressable
                onPress={() => router.push(item.route)}
                scaleTo={0.975}
                style={[styles.row, idx === MASTER_ITEMS.length - 1 && styles.lastRow]}
              >
                <View style={[styles.iconWrap, { backgroundColor: `${item.color}18` }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.sub}>{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
              </AnimatedPressable>
            </FadeInView>
          ))}
        </Card>
      </FadeInView>

      {isSuper && (
        <FadeInView delay={240} offsetY={14}>
          <SectionHeader title="Administration" subtitle="Super Admin only" />
          <Card style={styles.listCard}>
            <AnimatedPressable
              onPress={() => router.push('/(staff)/users')}
              scaleTo={0.975}
              style={[styles.row, styles.lastRow]}
            >
              <View style={[styles.iconWrap, { backgroundColor: `${colors.bad}15` }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={colors.bad} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Staff Users</Text>
                <Text style={styles.sub}>
                  Create admins, assign roles, reset passwords & deactivate
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
            </AnimatedPressable>
          </Card>
        </FadeInView>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 32 },
  listCard: { paddingVertical: 6, paddingHorizontal: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  lastRow: { borderBottomWidth: 0 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
});
