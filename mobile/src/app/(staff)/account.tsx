import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChangePasswordModal } from '../../components/ChangePasswordModal';
import { Card, OutlineButton, PrimaryButton, SectionHeader } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { label } from '../../lib/format';
import { defaultApiUrl } from '../../lib/storage';
import { colors, radius, spacing } from '../../lib/theme';

export default function StaffAccountScreen() {
  const { user, apiUrl, updateApiUrl, changePassword, logout } = useAuth();
  const [serverDraft, setServerDraft] = useState(apiUrl);
  const [savedMsg, setSavedMsg] = useState('');
  const [pwOpen, setPwOpen] = useState(false);

  useEffect(() => {
    setServerDraft(apiUrl);
  }, [apiUrl]);

  async function saveServer() {
    const saved = await updateApiUrl(serverDraft);
    setServerDraft(saved);
    setSavedMsg('Server URL updated');
    setTimeout(() => setSavedMsg(''), 2500);
  }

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
        <SectionHeader title="Backend Server URL" subtitle={`Active: ${apiUrl}`} />
        <TextInput
          value={serverDraft}
          onChangeText={setServerDraft}
          placeholder={defaultApiUrl()}
          placeholderTextColor={colors.subtle}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <View style={styles.row}>
          <OutlineButton
            title="Default"
            onPress={() => setServerDraft(defaultApiUrl())}
            style={{ flex: 0.7 }}
          />
          <PrimaryButton title="Save URL" onPress={saveServer} style={{ flex: 1 }} />
        </View>
        {savedMsg ? <Text style={styles.saved}>{savedMsg}</Text> : null}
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
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 10 },
  saved: { color: colors.ok, fontSize: 12.5, fontWeight: '600', marginTop: 8 },
});
