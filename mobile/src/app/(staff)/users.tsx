import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormField, FormModal, SelectField, ToggleField } from '../../components/FormModal';
import { ResetPasswordModal } from '../../components/ResetPasswordModal';
import { Card, EmptyState, ErrorBanner, LoadingView, OutlineButton, PrimaryButton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, del, patch, post } from '../../lib/api';
import { label } from '../../lib/format';
import { colors, radius, spacing } from '../../lib/theme';
import type { PagedResponse, StaffUser } from '../../lib/types';

export default function StaffUsersScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'SUPER_ADMIN'>('ADMIN');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [resetTarget, setResetTarget] = useState<StaffUser | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!isSuper) return;
      if (isRefresh) setRefreshing(true);
      setErr('');
      try {
        const qs = new URLSearchParams({ limit: '200' });
        if (debounced) qs.set('q', debounced);
        const res = await api<PagedResponse<StaffUser>>(`/users?${qs.toString()}`);
        setItems(res.items);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load staff users.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debounced, isSuper],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  if (!isSuper) return <Redirect href="/(staff)/manage" />;

  function openCreate() {
    setEditing(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('ADMIN');
    setIsActive(true);
    setFormErr('');
    setOpen(true);
  }

  function openEdit(u: StaffUser) {
    setEditing(u);
    setName(u.name);
    setEmail(u.email);
    setPassword('');
    setRole(u.role);
    setIsActive(u.isActive);
    setFormErr('');
    setOpen(true);
  }

  async function save() {
    setFormErr('');
    if (!name.trim()) {
      setFormErr('Name is required.');
      return;
    }
    if (!editing && (!email.trim() || password.length < 10)) {
      setFormErr('Email and password (min 10 characters) are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const isSelf = editing.id === user?.sub;
        await patch(`/users/${editing.id}`, {
          name: name.trim(),
          ...(isSelf ? {} : { role, isActive }),
        });
      } else {
        await post('/users', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        });
      }
      setOpen(false);
      await load(false);
    } catch (e: any) {
      setFormErr(e?.message || 'Failed to save staff account.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!editing || editing.id === user?.sub) return;
    Alert.alert('Delete staff account?', `Delete ${editing.name} (${editing.email})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setFormErr('');
          try {
            await del(`/users/${editing.id}`);
            setOpen(false);
            await load(false);
          } catch (e: any) {
            setFormErr(e?.message || 'Could not delete staff user.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  const editingSelf = editing?.id === user?.sub;

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={{ marginRight: 8 }} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search name or email…" placeholderTextColor={colors.subtle} style={styles.searchInput} />
        </View>
        <PrimaryButton title="New Staff Account" icon="person-add-outline" onPress={openCreate} style={{ paddingVertical: 9 }} />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Loading staff users…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          ListHeaderComponent={<ErrorBanner message={err} />}
          ListEmptyComponent={<EmptyState icon="people-outline" title="No staff users found" />}
          renderItem={({ item }) => {
            const isSelf = item.id === user?.sub;
            return (
              <Pressable onPress={() => openEdit(item)}>
                <Card>
                  <View style={styles.head}>
                    <Text style={styles.title}>
                      {item.name}
                      {isSelf ? ' (You)' : ''}
                    </Text>
                    <View style={[styles.pill, item.isActive ? styles.pillOn : styles.pillOff]}>
                      <Text style={[styles.pillText, { color: item.isActive ? colors.ok : colors.muted }]}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.email}>{item.email}</Text>
                  <Text style={styles.role}>{label(item.role)}</Text>
                </Card>
              </Pressable>
            );
          }}
        />
      )}

      <FormModal
        visible={open}
        title={editing ? 'Edit Staff Account' : 'New Staff Account'}
        subtitle={editingSelf ? 'Your own role & active state cannot be downgraded' : undefined}
        error={formErr}
        saving={saving}
        onClose={() => setOpen(false)}
        onSave={save}
        onDelete={editing && !editingSelf ? confirmDelete : undefined}
        extraFooter={
          editing ? (
            <OutlineButton
              title="Password"
              icon="key-outline"
              onPress={() => {
                const target = editing;
                setOpen(false);
                setResetTarget(target);
              }}
            />
          ) : undefined
        }
      >
        <FormField label="Full name" value={name} onChangeText={setName} required />
        {!editing && (
          <>
            <FormField
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              required
            />
            <FormField
              label="Password (min 10 chars)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              required
            />
          </>
        )}
        <SelectField
          label="Role"
          value={role}
          onChange={(v) => setRole(v as 'ADMIN' | 'SUPER_ADMIN')}
          disabled={editingSelf}
          options={[
            { value: 'ADMIN', label: 'Admin (Counselor)' },
            { value: 'SUPER_ADMIN', label: 'Super Admin' },
          ]}
        />
        {editing && (
          <ToggleField
            label="Active"
            value={isActive}
            onValueChange={setIsActive}
            disabled={editingSelf}
          />
        )}
      </FormModal>

      <ResetPasswordModal
        visible={!!resetTarget}
        title="Reset Staff Password"
        subtitle={resetTarget ? `${resetTarget.name} (${resetTarget.email})` : undefined}
        minLength={10}
        onClose={() => setResetTarget(null)}
        onSubmit={async (newPassword) => {
          if (!resetTarget) return;
          await patch(`/users/${resetTarget.id}/password`, { newPassword });
          Alert.alert('Password reset', `Updated password for ${resetTarget.email}.`);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  topBar: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: spacing.lg, paddingVertical: 10, gap: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  searchInput: { flex: 1, fontSize: 14.5, color: colors.ink, paddingVertical: 5 },
  listContent: { padding: spacing.lg, paddingBottom: 28 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink, flex: 1 },
  email: { fontSize: 13, color: colors.accent600, fontWeight: '600', marginTop: 2 },
  role: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
  pillOn: { backgroundColor: colors.okBg, borderColor: colors.okBorder },
  pillOff: { backgroundColor: colors.borderSubtle, borderColor: colors.border },
  pillText: { fontSize: 11, fontWeight: '700' },
});
