import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FormField, FormModal, ToggleField } from '../../components/FormModal';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, del, patch, post } from '../../lib/api';
import { colors, radius, spacing } from '../../lib/theme';
import type { PagedResponse, Program } from '../../lib/types';

export default function ProgramsScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);
  const [name, setName] = useState('');
  const [visaType, setVisaType] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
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
        const res = await api<PagedResponse<Program>>(`/programs?${qs.toString()}`);
        setItems(res.items);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load programs.');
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
    setVisaType('');
    setDuration('');
    setDescription('');
    setIsActive(true);
    setFormErr('');
    setOpen(true);
  }

  function openEdit(p: Program) {
    setEditing(p);
    setName(p.name);
    setVisaType(p.visaType ?? '');
    setDuration(p.duration ?? '');
    setDescription(p.description ?? '');
    setIsActive(p.isActive);
    setFormErr('');
    setOpen(true);
  }

  async function save() {
    setFormErr('');
    if (!name.trim()) {
      setFormErr('Program name is required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await patch(`/programs/${editing.id}`, {
          name: name.trim(),
          visaType: visaType.trim() || null,
          duration: duration.trim() || null,
          description: description.trim() || null,
          isActive,
        });
      } else {
        const body: Record<string, unknown> = { name: name.trim() };
        if (visaType.trim()) body.visaType = visaType.trim();
        if (duration.trim()) body.duration = duration.trim();
        if (description.trim()) body.description = description.trim();
        await post('/programs', body);
      }
      setOpen(false);
      await load(false);
    } catch (e: any) {
      setFormErr(e?.message || 'Failed to save program.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!editing) return;
    Alert.alert('Delete program?', `Delete ${editing.name}? Blocked if linked to universities or applications.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setFormErr('');
          try {
            await del(`/programs/${editing.id}`);
            setOpen(false);
            await load(false);
          } catch (e: any) {
            setFormErr(e?.message || 'Could not delete program.');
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
          <TextInput value={query} onChangeText={setQuery} placeholder="Search programs…" placeholderTextColor={colors.subtle} style={styles.searchInput} />
        </View>
        <PrimaryButton title="New Program" icon="add" onPress={openCreate} style={{ paddingVertical: 9 }} />
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Loading programs…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          ListHeaderComponent={<ErrorBanner message={err} />}
          ListEmptyComponent={<EmptyState icon="ribbon-outline" title="No programs yet" subtitle="Tap New Program to add degree levels or visa tracks." />}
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
                <Text style={styles.meta}>
                  {[item.visaType && `Visa: ${item.visaType}`, item.duration && `Duration: ${item.duration}`]
                    .filter(Boolean)
                    .join(' • ') || 'Tap to edit details'}
                </Text>
              </Card>
            </Pressable>
          )}
        />
      )}

      <FormModal
        visible={open}
        title={editing ? 'Edit Program' : 'New Program'}
        error={formErr}
        saving={saving}
        onClose={() => setOpen(false)}
        onSave={save}
        onDelete={editing && isSuper ? confirmDelete : undefined}
      >
        <FormField label="Name" value={name} onChangeText={setName} required placeholder="E.G. BACHELOR DEGREE" />
        <FormField label="Visa type" value={visaType} onChangeText={setVisaType} placeholder="E.G. D-2" />
        <FormField label="Duration" value={duration} onChangeText={setDuration} placeholder="E.G. 4 YEARS" />
        <FormField label="Description" value={description} onChangeText={setDescription} multiline />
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
