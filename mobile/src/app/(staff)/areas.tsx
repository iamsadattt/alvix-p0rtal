import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormField, FormModal, ToggleField } from '../../components/FormModal';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, del, patch, post } from '../../lib/api';
import { colors, radius, spacing } from '../../lib/theme';
import type { Area, PagedResponse } from '../../lib/types';

export default function AreasScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Area | null>(null);
  const [name, setName] = useState('');
  const [province, setProvince] = useState('');
  const [country, setCountry] = useState('South Korea');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setErr('');
      try {
        const qs = new URLSearchParams({ limit: '200' });
        if (debounced) qs.set('q', debounced);
        const res = await api<PagedResponse<Area>>(`/areas?${qs.toString()}`);
        setItems(res.items);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load areas.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debounced],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  function openCreate() {
    setEditing(null);
    setName('');
    setProvince('');
    setCountry('South Korea');
    setIsActive(true);
    setFormErr('');
    setOpen(true);
  }

  function openEdit(a: Area) {
    setEditing(a);
    setName(a.name);
    setProvince(a.province ?? '');
    setCountry(a.country ?? '');
    setIsActive(a.isActive);
    setFormErr('');
    setOpen(true);
  }

  async function save() {
    setFormErr('');
    if (!name.trim()) {
      setFormErr('Area name is required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await patch(`/areas/${editing.id}`, {
          name: name.trim(),
          province: province.trim() || null,
          country: country.trim() || undefined,
          isActive,
        });
      } else {
        const body: Record<string, unknown> = { name: name.trim() };
        if (province.trim()) body.province = province.trim();
        if (country.trim()) body.country = country.trim();
        await post('/areas', body);
      }
      setOpen(false);
      await load(false);
    } catch (e: any) {
      setFormErr(e?.message || 'Failed to save area.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!editing) return;
    Alert.alert('Delete area?', `Delete ${editing.name}? Blocked if universities use this area.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setFormErr('');
          try {
            await del(`/areas/${editing.id}`);
            setOpen(false);
            await load(false);
          } catch (e: any) {
            setFormErr(e?.message || 'Could not delete area.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={{ marginRight: 8 }} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search areas…" placeholderTextColor={colors.subtle} style={styles.searchInput} />
        </View>
        <PrimaryButton title="New Area" icon="add" onPress={openCreate} style={{ paddingVertical: 9 }} />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Loading areas…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          ListHeaderComponent={<ErrorBanner message={err} />}
          ListEmptyComponent={<EmptyState icon="location-outline" title="No areas yet" subtitle="Add cities or regions before creating universities." />}
          renderItem={({ item }) => (
            <Pressable onPress={() => openEdit(item)}>
              <Card>
                <View style={styles.head}>
                  <Text style={styles.title}>{item.name}</Text>
                  <View style={[styles.pill, item.isActive ? styles.pillOn : styles.pillOff]}>
                    <Text style={[styles.pillText, { color: item.isActive ? colors.ok : colors.muted }]}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.meta}>{[item.province, item.country].filter(Boolean).join(' • ')}</Text>
              </Card>
            </Pressable>
          )}
        />
      )}

      <FormModal
        visible={open}
        title={editing ? 'Edit Area' : 'New Area'}
        error={formErr}
        saving={saving}
        onClose={() => setOpen(false)}
        onSave={save}
        onDelete={editing && isSuper ? confirmDelete : undefined}
      >
        <FormField label="Area / city name" value={name} onChangeText={setName} required placeholder="E.G. SEOUL" />
        <FormField label="Province / region" value={province} onChangeText={setProvince} />
        <FormField label="Country" value={country} onChangeText={setCountry} placeholder="South Korea" />
        {editing && <ToggleField label="Active" value={isActive} onValueChange={setIsActive} />}
      </FormModal>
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
  meta: { fontSize: 12.5, color: colors.muted, marginTop: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
  pillOn: { backgroundColor: colors.okBg, borderColor: colors.okBorder },
  pillOff: { backgroundColor: colors.borderSubtle, borderColor: colors.border },
  pillText: { fontSize: 11, fontWeight: '700' },
});
