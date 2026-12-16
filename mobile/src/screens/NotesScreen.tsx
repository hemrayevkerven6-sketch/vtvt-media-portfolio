import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { listNotes, type Note, type NoteStatus } from '../lib/notes';
import { statusColor, useTheme } from '../lib/theme';

interface Props {
  onOpen: (id: string) => void;
  onCreate: () => void;
  onSignOut: () => void;
  onChangeServer: () => void;
  refreshToken: number;
}

const FILTERS: { value: NoteStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
  { value: 'private', label: 'Private' },
];

function relative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function NotesScreen({
  onOpen,
  onCreate,
  onSignOut,
  onChangeServer,
  refreshToken,
}: Props) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<NoteStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useRef(0);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      const id = ++request.current;
      if (mode === 'initial') setLoading(true);
      try {
        const rows = await listNotes(search, status);
        if (id === request.current) {
          setNotes(rows);
          setError(null);
        }
      } catch (caught) {
        if (id === request.current) {
          setError(caught instanceof Error ? caught.message : 'Could not load notes.');
        }
      } finally {
        if (id === request.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [search, status],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, search ? 280 : 0);
    return () => clearTimeout(timer);
  }, [load, search, refreshToken]);

  const countLabel = useMemo(
    () => `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`,
    [notes.length],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Notes</Text>
          <Text style={styles.subtitle}>{loading ? 'Loading…' : countLabel}</Text>
        </View>
        <TouchableOpacity style={styles.iconButton} onPress={onChangeServer} accessibilityLabel="Server settings">
          <Ionicons name="settings-outline" size={20} color={theme.muted} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconButton} onPress={onSignOut} accessibilityLabel="Sign out">
          <Ionicons name="log-out-outline" size={21} color={theme.muted} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={17} color={theme.faint} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search notes"
          placeholderTextColor={theme.faint}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      <View style={styles.filters}>
        {FILTERS.map((filter) => {
          const active = status === filter.value;
          return (
            <TouchableOpacity
              key={filter.value}
              onPress={() => setStatus(filter.value)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{filter.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error && (
        <TouchableOpacity style={styles.errorBox} onPress={() => void load()}>
          <Text style={styles.errorText}>{error} — tap to retry</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load('refresh');
            }}
            tintColor={theme.brand}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={theme.brand} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={34} color={theme.faint} />
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.emptyText}>Tap + and write the first note.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => onOpen(item.id)} activeOpacity={0.7}>
            <View style={styles.rowTop}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.title.trim() || 'Untitled note'}
              </Text>
              <View style={[styles.dot, { backgroundColor: statusColor(item.status, theme) }]} />
            </View>
            <Text style={styles.rowExcerpt} numberOfLines={2}>
              {item.excerpt || 'No summary yet'}
            </Text>
            <View style={styles.rowMeta}>
              <Text style={styles.rowMetaText}>{relative(item.updated_at)}</Text>
              <Text style={styles.rowMetaDot}>·</Text>
              <Text style={styles.rowMetaText}>{item.reading_minutes} min</Text>
              {item.tags.slice(0, 2).map((tag) => (
                <Text key={tag.id} style={styles.rowTag}>
                  #{tag.name_en}
                </Text>
              ))}
            </View>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: 24 + insets.bottom }]}
        onPress={onCreate}
        activeOpacity={0.85}
        accessibilityLabel="New note"
      >
        <Ionicons name="add" size={30} color={theme.onBrand} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const makeStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 6,
      paddingBottom: 10,
      gap: 6,
    },
    title: { fontSize: 30, fontWeight: '800', letterSpacing: -1, color: theme.text },
    subtitle: { fontSize: 13, color: theme.muted, marginTop: 1 },
    iconButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 16,
      paddingHorizontal: 12,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.soft,
      borderWidth: 1,
      borderColor: theme.border,
    },
    search: { flex: 1, fontSize: 16, color: theme.text, paddingVertical: 0 },
    filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
    chip: {
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    chipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
    chipText: { fontSize: 13, fontWeight: '600', color: theme.muted },
    chipTextActive: { color: theme.onBrand },
    errorBox: {
      marginHorizontal: 16,
      marginBottom: 8,
      padding: 12,
      borderRadius: 10,
      backgroundColor: theme.dark ? 'rgba(248,113,113,0.12)' : '#fef2f2',
    },
    errorText: { color: theme.danger, fontSize: 13 },
    row: {
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderRadius: 14,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 10,
    },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rowTitle: { flex: 1, fontSize: 16.5, fontWeight: '700', color: theme.text, letterSpacing: -0.2 },
    dot: { width: 7, height: 7, borderRadius: 4 },
    rowExcerpt: { fontSize: 13.5, color: theme.muted, marginTop: 4, lineHeight: 19 },
    rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' },
    rowMetaText: { fontSize: 11.5, color: theme.faint },
    rowMetaDot: { fontSize: 11.5, color: theme.faint },
    rowTag: { fontSize: 11.5, color: theme.brand },
    empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: theme.text, marginTop: 6 },
    emptyText: { fontSize: 14, color: theme.muted },
    fab: {
      position: 'absolute',
      right: 20,
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: theme.brand,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#0f172a',
      shadowOpacity: 0.25,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
  });
