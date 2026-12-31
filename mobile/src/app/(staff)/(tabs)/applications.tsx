import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ApplicationModal } from '../../../components/ApplicationModal';
import { FormModal, SelectField } from '../../../components/FormModal';
import {
  Card,
  EmptyState,
  ErrorBanner,
  FilterChips,
  LoadingView,
  OutlineButton,
  PrimaryButton,
  StatusBadge,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { api, downloadAndShareXlsx } from '../../../lib/api';
import { APPLICATION_STATUSES, formatDate, fullName, label, todayIso } from '../../../lib/format';
import { colors, spacing } from '../../../lib/theme';
import type {
  ApplicationItem,
  Area,
  Intake,
  Major,
  PagedResponse,
  Program,
  University,
} from '../../../lib/types';

const PAGE_SIZE = 20;

export default function StaffApplicationsScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState('');
  const [areaId, setAreaId] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [programId, setProgramId] = useState('');
  const [majorId, setMajorId] = useState('');
  const [intakeId, setIntakeId] = useState('');

  const [filterOpen, setFilterOpen] = useState(false);
  const [areas, setAreas] = useState<Area[]>([]);
  const [unis, setUnis] = useState<University[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);

  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [err, setErr] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ApplicationItem | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!filterOpen) return;
    Promise.all([
      api<PagedResponse<Area>>('/areas?limit=200'),
      api<PagedResponse<University>>('/universities?limit=200'),
      api<PagedResponse<Program>>('/programs?limit=200'),
      api<PagedResponse<Major>>('/majors?limit=200'),
      api<PagedResponse<Intake>>('/intakes?limit=200'),
    ])
      .then(([a, u, p, m, i]) => {
        setAreas(a.items);
        setUnis(u.items);
        setPrograms(p.items);
        setMajors(m.items);
        setIntakes(i.items);
      })
      .catch(() => {});
  }, [filterOpen]);

  const buildFilterParams = useCallback(() => {
    const qs = new URLSearchParams();
    if (debounced) qs.set('q', debounced);
    if (status) qs.set('status', status);
    if (areaId) qs.set('areaId', areaId);
    if (universityId) qs.set('universityId', universityId);
    if (programId) qs.set('programId', programId);
    if (majorId) qs.set('majorId', majorId);
    if (intakeId) qs.set('intakeId', intakeId);
    return qs;
  }, [debounced, status, areaId, universityId, programId, majorId, intakeId]);

  const fetchPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      setErr('');
      try {
        const qs = buildFilterParams();
        qs.set('page', String(targetPage));
        qs.set('limit', String(PAGE_SIZE));
        const res = await api<PagedResponse<ApplicationItem>>(`/applications?${qs.toString()}`);
        setTotal(res.total);
        setPage(targetPage);
        setItems((prev) => (targetPage === 1 ? res.items : [...prev, ...res.items]));
      } catch (e: any) {
        setErr(e?.message || 'Failed to load applications.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [buildFilterParams],
  );

  useFocusEffect(
    useCallback(() => {
      fetchPage(1, 'initial');
    }, [fetchPage]),
  );

  async function handleExport() {
    setExportBusy(true);
    setErr('');
    try {
      const qs = buildFilterParams().toString();
      await downloadAndShareXlsx(
        `/applications/export${qs ? `?${qs}` : ''}`,
        `applications-${todayIso()}.xlsx`,
      );
    } catch (e: any) {
      setErr(e?.message || 'Failed to export Excel.');
    } finally {
      setExportBusy(false);
    }
  }

  const activeFilters = [areaId, universityId, programId, majorId, intakeId].filter(Boolean).length;
  const hasMore = items.length < total;

  return (
    <View style={styles.screen}>
      <View style={styles.topControls}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={{ marginRight: 8 }} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search app ID, student, or passport…"
            placeholderTextColor={colors.subtle}
            autoCorrect={false}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} style={{ padding: 4 }}>
              <Ionicons name="close-circle" size={18} color={colors.subtle} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.actionRow}>
          <PrimaryButton
            title="New Application"
            icon="add-circle-outline"
            onPress={() => setCreateOpen(true)}
            style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 10 }}
          />
          <OutlineButton
            title={activeFilters ? `Filters (${activeFilters})` : 'Filters'}
            icon="options-outline"
            onPress={() => setFilterOpen(true)}
            style={{ paddingVertical: 7 }}
          />
          <OutlineButton
            title="Excel"
            icon="download-outline"
            loading={exportBusy}
            onPress={handleExport}
            style={{ paddingVertical: 7 }}
          />
        </View>
        <View style={{ paddingHorizontal: spacing.md, paddingBottom: 8 }}>
          <FilterChips
            value={status}
            onChange={setStatus}
            options={[
              { value: '', label: 'All' },
              ...APPLICATION_STATUSES.map((s) => ({ value: s, label: label(s) })),
            ]}
          />
        </View>
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Loading applications…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchPage(1, 'refresh')} />
          }
          ListHeaderComponent={
            <>
              <ErrorBanner message={err} />
              <Text style={styles.count}>
                {total} application{total === 1 ? '' : 's'} • Tap any card to edit
              </Text>
            </>
          }
          ListEmptyComponent={
            <EmptyState
              icon="layers-outline"
              title="No matching applications"
              subtitle="Adjust filters or tap New Application above to create one."
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => setEditing(item)}>
              <Card>
                <View style={styles.head}>
                  <Text style={styles.appId}>{item.applicationId}</Text>
                  <StatusBadge value={item.status} />
                </View>
                <Text style={styles.student}>
                  {fullName(item.applicant?.firstName, item.applicant?.lastName)} ({item.applicant?.passportNumber ?? '—'})
                </Text>
                <Text style={styles.uni}>{item.university?.name ?? '—'}</Text>
                <Text style={styles.meta}>
                  {[item.program?.name, item.major?.name, item.intake?.name].filter(Boolean).join(' • ')}
                </Text>
                <Text style={styles.date}>Date: {formatDate(item.applicationDate)}</Text>
              </Card>
            </Pressable>
          )}
          ListFooterComponent={
            hasMore ? (
              <OutlineButton
                title="Load more"
                loading={loadingMore}
                onPress={() => fetchPage(page + 1, 'more')}
                style={{ marginTop: 4 }}
              />
            ) : undefined
          }
        />
      )}

      <FormModal
        visible={filterOpen}
        title="Filter Applications"
        saveLabel="Apply Filters"
        onClose={() => setFilterOpen(false)}
        onSave={() => setFilterOpen(false)}
        extraFooter={
          activeFilters ? (
            <OutlineButton
              title="Clear"
              onPress={() => {
                setAreaId('');
                setUniversityId('');
                setProgramId('');
                setMajorId('');
                setIntakeId('');
              }}
            />
          ) : undefined
        }
      >
        <SelectField
          label="Intake"
          value={intakeId}
          onChange={setIntakeId}
          allowClear
          placeholder="All intakes"
          options={intakes.map((i) => ({ value: i.id, label: i.name }))}
        />
        <SelectField
          label="Area"
          value={areaId}
          onChange={setAreaId}
          allowClear
          placeholder="All areas"
          options={areas.map((a) => ({ value: a.id, label: a.name, subtitle: a.country }))}
        />
        <SelectField
          label="University"
          value={universityId}
          onChange={setUniversityId}
          allowClear
          placeholder="All universities"
          options={unis.map((u) => ({ value: u.id, label: u.name }))}
        />
        <SelectField
          label="Program"
          value={programId}
          onChange={setProgramId}
          allowClear
          placeholder="All programs"
          options={programs.map((p) => ({ value: p.id, label: p.name }))}
        />
        <SelectField
          label="Major"
          value={majorId}
          onChange={setMajorId}
          allowClear
          placeholder="All majors"
          options={majors.map((m) => ({ value: m.id, label: m.name }))}
        />
      </FormModal>

      <ApplicationModal
        visible={createOpen}
        canDelete={isSuper}
        onClose={() => setCreateOpen(false)}
        onSaved={(created) => {
          setItems((prev) => [created, ...prev]);
          setTotal((t) => t + 1);
        }}
      />

      <ApplicationModal
        visible={!!editing}
        application={editing}
        canDelete={isSuper}
        onClose={() => setEditing(null)}
        onSaved={(updated) => setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))}
        onDeleted={(deletedId) => {
          setItems((prev) => prev.filter((it) => it.id !== deletedId));
          setTotal((t) => Math.max(0, t - 1));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  topControls: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 14.5, color: colors.ink, paddingVertical: 6 },
  listContent: { padding: spacing.lg, paddingBottom: 28 },
  count: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: 10,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  appId: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  student: { fontSize: 13, fontWeight: '600', color: colors.accent600 },
  uni: { fontSize: 15, fontWeight: '700', color: colors.brand800, marginTop: 2 },
  meta: { fontSize: 12.5, color: colors.inkSoft, marginTop: 2 },
  date: { fontSize: 11.5, color: colors.muted, marginTop: 6 },
});
