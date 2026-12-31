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
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ApplicantFormModal } from '../../../components/ApplicantFormModal';
import {
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  OutlineButton,
  PrimaryButton,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { api, downloadAndShareXlsx } from '../../../lib/api';
import { formatDate, fullName, todayIso } from '../../../lib/format';
import { colors, radius, spacing } from '../../../lib/theme';
import type { Applicant, PagedResponse } from '../../../lib/types';

const PAGE_SIZE = 20;

export default function StaffApplicantsScreen() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<Applicant[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const fetchPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      setErr('');
      try {
        const qs = new URLSearchParams({
          page: String(targetPage),
          limit: String(PAGE_SIZE),
        });
        if (debounced) qs.set('q', debounced);
        const res = await api<PagedResponse<Applicant>>(`/applicants?${qs.toString()}`);
        setTotal(res.total);
        setPage(targetPage);
        setItems((prev) => (targetPage === 1 ? res.items : [...prev, ...res.items]));
      } catch (e: any) {
        setErr(e?.message || 'Failed to load applicants.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [debounced],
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
      const qs = debounced ? `?q=${encodeURIComponent(debounced)}` : '';
      await downloadAndShareXlsx(`/applicants/export${qs}`, `applicants-${todayIso()}.xlsx`);
    } catch (e: any) {
      setErr(e?.message || 'Failed to export Excel.');
    } finally {
      setExportBusy(false);
    }
  }

  const hasMore = items.length < total;

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={colors.muted} style={{ marginRight: 8 }} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name or passport number…"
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
            title="New Applicant"
            icon="person-add-outline"
            onPress={() => setCreateOpen(true)}
            style={{ flex: 1, paddingVertical: 9 }}
          />
          <OutlineButton
            title="Excel"
            icon="download-outline"
            loading={exportBusy}
            onPress={handleExport}
            style={{ paddingVertical: 8 }}
          />
        </View>
      </View>

      {loading && items.length === 0 ? (
        <LoadingView label="Searching applicants…" />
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
                {total} applicant{total === 1 ? '' : 's'}
              </Text>
            </>
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No applicants found"
              subtitle={
                debounced
                  ? 'Try a different name or passport number.'
                  : 'Tap New Applicant above to register the first student.'
              }
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/(staff)/applicant/${item.id}`)}>
              <Card style={styles.rowCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(item.firstName?.[0] ?? '?').toUpperCase()}
                    {(item.lastName?.[0] ?? '').toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{fullName(item.firstName, item.lastName)}</Text>
                  <Text style={styles.sub}>Passport {item.passportNumber}</Text>
                  <Text style={styles.meta}>
                    {[
                      item.country,
                      item.passportExpiryDate ? `Exp ${formatDate(item.passportExpiryDate)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Tap to view dossier & documents'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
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

      <ApplicantFormModal
        visible={createOpen}
        canDelete={isSuper}
        onClose={() => setCreateOpen(false)}
        onSaved={(created) => {
          setItems((prev) => [created, ...prev]);
          setTotal((t) => t + 1);
          router.push(`/(staff)/applicant/${created.id}`);
        }}
      />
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
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: colors.ink,
    paddingVertical: 6,
  },
  actionRow: { flexDirection: 'row', gap: 8 },
  listContent: { padding: spacing.lg, paddingBottom: 28 },
  count: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 10,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.brand800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  name: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 12.5, color: colors.accent600, fontWeight: '600', marginTop: 1 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
