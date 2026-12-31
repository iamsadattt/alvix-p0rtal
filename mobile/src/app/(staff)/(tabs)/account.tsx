import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { ChangePasswordModal } from '../../../components/ChangePasswordModal';
import { Card, OutlineButton, SectionHeader } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { label } from '../../../lib/format';
import { colors, radius, spacing } from '../../../lib/theme';

export default function StaffAccountScreen() {
  const { user, changePassword, logout } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);

  function confirmLogout() {
    Alert.alert('Sign out', 'Sign out of the Alvix Staff Companion?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.roleBadge}>{user ? label(user.role) : 'Staff'}</Text>
        <Text style={styles.title}>Alvix Staff Portal</Text>
        <Text style={styles.sub}>
          Full access to dashboard analytics, applicants, checklists, applications, master data, exports, and PDFs
          {user?.role === 'SUPER_ADMIN' ? ' — plus staff user management and deletions.' : '.'}
        </Text>
      </Card>

      <Card>
        <SectionHeader title="Security" />
        <OutlineButton
          title="Change Password"
          icon="lock-closed-outline"
          onPress={() => setPwOpen(true)}
          style={{ marginBottom: 10 }}
        />
        <OutlineButton title="Sign Out" icon="log-out-outline" danger onPress={confirmLogout} />
      </Card>

      <ChangePasswordModal
        visible={pwOpen}
        minLength={10}
        onClose={() => setPwOpen(false)}
        onSubmit={changePassword}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.lg, paddingBottom: 32 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    color: colors.accent600,
    fontSize: 11.5,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginBottom: 8,
  },
  title: { fontSize: 19, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 19 },
});
