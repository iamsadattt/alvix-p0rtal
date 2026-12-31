import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  FormField,
  FormModal,
  MultiSelectField,
  SelectField,
  ToggleField,
} from '../../components/FormModal';
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  OutlineButton,
  PrimaryButton,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, del, patch, post } from '../../lib/api';
import { colors, radius, spacing } from '../../lib/theme';
import type { Area, PagedResponse, Program, University } from '../../lib/types';

export default function UniversitiesScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [areaFilterOpen, setAreaFilterOpen] = useState(false);
  const [items, setItems] = useState<University[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<University | null>(null);
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [programIds, setProgramIds] = useState<string[]>([]);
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
        if (areaFilter) qs.set('areaId', areaFilter);
        const [u, a, p] = await Promise.all([
          api<PagedResponse<University>>(`/universities?${qs.toString()}`),
          api<PagedResponse<Area>>('/areas?limit=200'),
          api<PagedResponse<Program>>('/programs?limit=200'),
        ]);
        setItems(u.items);
        setAreas(a.items);
        setPrograms(p.items);
      } catch (e: any) {
        setErr(e?.message || 'Failed to load universities.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debounced, areaFilter],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  function openCreate() {
    setEditing(null);
    setName('');
    setAreaId(areaFilter || areas[0]?.id || '');
    setWebsite('');
    setDescription('');
    setProgramIds([]);
    setIsActive(true);
    setFormErr('');
    setModalOpen(true);
  }

  function openEdit(u: University) {
    setEditing(u);
    setName(u.name);
    setAreaId(u.areaId);
    setWebsite(u.website ?? '');
    setDescription(u.description ?? '');
    setProgramIds((u.programs ?? []).map((p) => p.id));
    setIsActive(u.isActive);
    setFormErr('');
    setModalOpen(true);
  }

  async function save() {
    setFormErr('');
    if (!name.trim() || !areaId) {
      setFormErr('University name and area are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await patch(`/universities/${editing.id}`, {
          name: name.trim(),
          areaId,
          website: website.trim() || null,
          description: description.trim() || null,
          programIds,
          isActive,
        });
      } else {
        const body: Record<string, unknown> = {
          name: name.trim(),
          areaId,
          programIds,
        };
        if (website.trim()) body.website = website.trim();
        if (description.trim()) body.description = description.trim();
        await post('/universities', body);
      }
      setModalOpen(false);
      await load(false);
    } catch (e: any) {
      setFormErr(e?.message || 'Failed to save university.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!editing) return;
    Alert.alert('Delete university?', `Delete ${editing.name}? Blocked if applications reference it.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setFormErr('');
          try {
            await del(`/universities/${editing.id}`);
            setModalOpen(false);
            await load(false);
          } catch (e: any) {
            setFormErr(e?.message || 'Could not delete university.');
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
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search universities…"
            placeholderTextColor={colors.subtle}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.subtle} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.actionRow}>
          <PrimaryButton title="New University" icon="add" onPress={openCreate} style={{ flex: 1, paddingVertical: 9 }} />
          <OutlineButton
            title={
              areaFilter
                ? areas.find((a) => a.id === areaFilter)?.name ?? 'Area'
                : 'Area'
            }
            icon="location-outline"
            onPress={() => setAreaFilterOpen(true)}
            style={{ paddingVertical: 8 }}
          />
        </View>
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Loading universities…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
          ListHeaderComponent={<ErrorBanner message={err} />}
          ListEmptyComponent={
            <EmptyState
              icon="school-outline"
              title="No universities yet"
              subtitle="Add an area and programs first, then register universities."
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => openEdit(item)}>
              <Card>
                <View style={styles.head}>
                  <Text style={styles.title}>{item.name}</Text>
                  <View style={[styles.pill, item.isActive ? styles.pillOn : styles.pillOff]}>
                    <Text style={[styles.pillText, item.isActive ? { color: colors.ok } : { color: colors.muted }]}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.sub}>{item.area?.name ?? '—'}</Text>
                <Text style={styles.meta}>
                  {(item.programs ?? []).length} program{(item.programs ?? []).length === 1 ? '' : 's'}
                  {item.website ? ` • ${item.website}` : ''}
                </Text>
              </Card>
            </Pressable>
          )}
        />
      )}

      <FormModal
        visible={areaFilterOpen}
        title="Filter by Area"
        saveLabel="Done"
        onClose={() => setAreaFilterOpen(false)}
        onSave={() => setAreaFilterOpen(false)}
        extraFooter={
          areaFilter ? (
            <OutlineButton title="Clear" onPress={() => setAreaFilter('')} />
          ) : undefined
        }
      >
        <SelectField
          label="Area"
          value={areaFilter}
          onChange={setAreaFilter}
          allowClear
          placeholder="All areas"
          options={areas.map((a) => ({ value: a.id, label: a.name, subtitle: a.country }))}
        />
      </FormModal>

      <FormModal
        visible={modalOpen}
        title={editing ? 'Edit University' : 'New University'}
        error={formErr}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSave={save}
        onDelete={editing && isSuper ? confirmDelete : undefined}
      >
        <FormField label="Name" value={name} onChangeText={setName} required />
        <SelectField
          label="Area"
          value={areaId}
          onChange={setAreaId}
          required
          placeholder="Select area…"
          options={areas.map((a) => ({ value: a.id, label: a.name, subtitle: a.country }))}
        />
        <FormField
          label="Website"
          value={website}
          onChangeText={setWebsite}
          placeholder="https://…"
          autoCapitalize="none"
          keyboardType="url"
        />
        <FormField label="Description" value={description} onChangeText={setDescription} multiline />
        <MultiSelectField
          label="Offered Programs"
          values={programIds}
          onChange={setProgramIds}
          options={programs.map((p) => ({
            value: p.id,
            label: p.name,
            subtitle: [p.visaType, p.duration].filter(Boolean).join(' • ') || undefined,
          }))}
        />
        {editing && <ToggleField label="Active" value={isActive} onValueChange={setIsActive} />}
      </FormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: 8,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  searchInput: { flex: 1, fontSize: 14.5, color: colors.ink, paddingVertical: 5 },
  actionRow: { flexDirection: 'row', gap: 8 },
  listContent: { padding: spacing.lg, paddingBottom: 28 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink, flex: 1 },
  sub: { fontSize: 13, color: colors.accent600, fontWeight: '600', marginTop: 3 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
  pillOn: { backgroundColor: colors.okBg, borderColor: colors.okBorder },
  pillOff: { backgroundColor: colors.borderSubtle, borderColor: colors.border },
  pillText: { fontSize: 11, fontWeight: '700' },
});
