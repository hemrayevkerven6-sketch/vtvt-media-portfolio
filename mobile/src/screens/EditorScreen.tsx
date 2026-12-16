import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buildExcerpt,
  buildSlug,
  deleteNote,
  ensureTag,
  getNote,
  listTags,
  markdownToHtml,
  plainText,
  readingMinutes,
  setNoteTags,
  updateNote,
  type Note,
  type NoteStatus,
  type Tag,
} from '../lib/notes';
import { statusColor, useTheme } from '../lib/theme';

interface Props {
  noteId: string;
  ownerId: string;
  onClose: (changed: boolean) => void;
}

const STATUSES: NoteStatus[] = ['private', 'draft', 'published'];

export function EditorScreen({ noteId, ownerId, onClose }: Props) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const insets = useSafeAreaInsets();

  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [status, setStatus] = useState<NoteStatus>('private');
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hydrated = useRef(false);
  const dirty = useRef(false);
  const state = useRef({ title: '', markdown: '', status: 'private' as NoteStatus, tagIds: [] as string[] });
  const selection = useRef({ start: 0, end: 0 });

  state.current = { title, markdown, status, tagIds };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [loaded, allTags] = await Promise.all([getNote(noteId), listTags()]);
        if (cancelled) return;
        setNote(loaded);
        setTitle(loaded.title);
        setMarkdown(loaded.content_md || '');
        setStatus(loaded.status);
        setTags(allTags);
        setTagIds(loaded.tags.map((tag) => tag.id));
        state.current = {
          title: loaded.title,
          markdown: loaded.content_md || '',
          status: loaded.status,
          tagIds: loaded.tags.map((tag) => tag.id),
        };
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Could not open the note.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          hydrated.current = true;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [noteId]);

  const save = useCallback(
    async (force = false): Promise<boolean> => {
      if (!force && !dirty.current) return true;
      const current = state.current;
      setSaving(true);
      try {
        const titleValue = current.title.trim();
        await updateNote(noteId, {
          title: titleValue,
          slug: note?.slug?.includes('untitled') && titleValue ? buildSlug(titleValue) : undefined,
          excerpt: buildExcerpt(current.markdown),
          content_md: current.markdown,
          content_html: markdownToHtml(current.markdown),
          reading_minutes: readingMinutes(current.markdown),
          status: current.status,
          published_at: current.status === 'published' ? new Date().toISOString() : null,
        });
        await setNoteTags(noteId, current.tagIds);
        dirty.current = false;
        setSavedAt(new Date().toISOString());
        setError(null);
        return true;
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not save the note.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [note?.slug, noteId],
  );

  const saveRef = useRef(save);
  saveRef.current = save;

  // Autosave shortly after typing stops.
  useEffect(() => {
    if (!hydrated.current || !dirty.current) return;
    const timer = setTimeout(() => {
      void saveRef.current();
    }, 800);
    return () => clearTimeout(timer);
  }, [title, markdown, status, tagIds]);

  // Save when the app goes to the background (switching apps, locking the phone).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active' && dirty.current) void saveRef.current();
    });
    return () => sub.remove();
  }, []);

  const close = useCallback(
    async (force = false) => {
      if (!force && dirty.current) {
        const ok = await saveRef.current(true);
        if (!ok) {
          Alert.alert('Not saved', 'The note could not be saved. Close anyway?', [
            { text: 'Keep writing', style: 'cancel' },
            { text: 'Close', style: 'destructive', onPress: () => onClose(true) },
          ]);
          return;
        }
      }

      const current = state.current;
      const empty = !current.title.trim() && !plainText(current.markdown) && !current.tagIds.length;
      if (empty && note?.slug?.includes('untitled')) {
        try {
          await deleteNote(noteId);
        } catch {
          /* ignore */
        }
      }
      onClose(true);
    },
    [note?.slug, noteId, onClose],
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      void close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  function bump() {
    dirty.current = true;
  }

  function applyFormat(prefix: string, suffix = '') {
    const { start, end } = selection.current;
    const before = markdown.slice(0, start);
    const selected = markdown.slice(start, end);
    const after = markdown.slice(end);
    setMarkdown(`${before}${prefix}${selected}${suffix}${after}`);
    bump();
  }

  function pickStatus() {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['Cancel', 'Private', 'Draft', 'Published'],
        cancelButtonIndex: 0,
        title: 'Who can see this note?',
      },
      (index) => {
        if (index > 0) {
          setStatus(STATUSES[index - 1]);
          bump();
        }
      },
    );
  }

  function toggleTag(tag: Tag) {
    setTagIds((current) =>
      current.includes(tag.id) ? current.filter((id) => id !== tag.id) : [...current, tag.id],
    );
    bump();
  }

  function addTag() {
    Alert.prompt('New tag', 'Name', async (value) => {
      const name = value?.trim();
      if (!name) return;
      try {
        const tag = await ensureTag(name, ownerId);
        setTags((current) => (current.some((entry) => entry.id === tag.id) ? current : [...current, tag]));
        setTagIds((current) => (current.includes(tag.id) ? current : [...current, tag.id]));
        bump();
      } catch (caught) {
        Alert.alert('Tag', caught instanceof Error ? caught.message : 'Could not create the tag.');
      }
    });
  }

  function confirmDelete() {
    Alert.alert('Delete note', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNote(noteId);
            onClose(true);
          } catch (caught) {
            Alert.alert('Delete', caught instanceof Error ? caught.message : 'Could not delete.');
          }
        },
      },
    ]);
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={theme.brand} />
      </SafeAreaView>
    );
  }

  if (error && !note) {
    return (
      <SafeAreaView style={[styles.safe, { padding: 24, justifyContent: 'center' }]}>
        <Text style={{ color: theme.danger, textAlign: 'center' }}>{error}</Text>
        <TouchableOpacity onPress={() => onClose(false)} style={{ marginTop: 16 }}>
          <Text style={{ color: theme.brand, textAlign: 'center', fontWeight: '600' }}>Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => void close()} style={styles.headerButton} accessibilityLabel="Back to notes">
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>

        <TouchableOpacity onPress={pickStatus} style={[styles.statusPill, { borderColor: statusColor(status, theme) }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor(status, theme) }]} />
          <Text style={[styles.statusText, { color: statusColor(status, theme) }]}>{status}</Text>
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <Text style={styles.saveState}>
          {saving ? 'Saving…' : error ? 'Not saved' : savedAt ? 'Saved' : ''}
        </Text>
        <TouchableOpacity onPress={confirmDelete} style={styles.headerButton} accessibilityLabel="Delete note">
          <Ionicons name="trash-outline" size={20} color={theme.muted} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <TextInput
            style={styles.title}
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              bump();
            }}
            placeholder="Note title"
            placeholderTextColor={theme.faint}
            autoFocus={!note?.title}
            returnKeyType="next"
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags}>
            {tags.map((tag) => {
              const active = tagIds.includes(tag.id);
              return (
                <TouchableOpacity
                  key={tag.id}
                  onPress={() => toggleTag(tag)}
                  style={[styles.tag, active && styles.tagActive]}
                >
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>#{tag.name_en}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity onPress={addTag} style={styles.tagAdd}>
              <Ionicons name="add" size={15} color={theme.brand} />
              <Text style={styles.tagAddText}>Tag</Text>
            </TouchableOpacity>
          </ScrollView>

          <TextInput
            style={styles.body}
            value={markdown}
            onChangeText={(value) => {
              setMarkdown(value);
              bump();
            }}
            onSelectionChange={(event) => {
              selection.current = event.nativeEvent.selection;
            }}
            placeholder="Start writing… Markdown works: ## heading, **bold**, - list, ``` code"
            placeholderTextColor={theme.faint}
            multiline
            textAlignVertical="top"
            scrollEnabled={false}
            autoCorrect
            autoCapitalize="sentences"
          />
        </ScrollView>

        <View style={[styles.toolbar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('\n## ')}>
            <Text style={styles.toolText}>H2</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('**', '**')}>
            <Text style={[styles.toolText, { fontWeight: '800' }]}>B</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('_', '_')}>
            <Text style={[styles.toolText, { fontStyle: 'italic' }]}>I</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('\n- ')}>
            <Ionicons name="list" size={19} color={theme.muted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('\n```\n', '\n```')}>
            <Ionicons name="code-slash" size={19} color={theme.muted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.tool} onPress={() => applyFormat('[', '](https://)')}>
            <Ionicons name="link" size={19} color={theme.muted} />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={styles.tool} onPress={() => void save(true)}>
            <Ionicons name="checkmark" size={20} color={theme.brand} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 6,
      gap: 6,
    },
    headerButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      backgroundColor: theme.soft,
    },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
    saveState: { fontSize: 12, color: theme.faint, marginRight: 4 },
    title: {
      fontSize: 27,
      fontWeight: '800',
      letterSpacing: -0.8,
      color: theme.text,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 6,
    },
    tags: { paddingHorizontal: 20, paddingVertical: 8, gap: 8, alignItems: 'center' },
    tag: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    tagActive: { backgroundColor: theme.brandSoft, borderColor: theme.brand },
    tagText: { fontSize: 12.5, color: theme.muted, fontWeight: '600' },
    tagTextActive: { color: theme.brand },
    tagAdd: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.border,
    },
    tagAddText: { fontSize: 12.5, color: theme.brand, fontWeight: '600' },
    body: {
      minHeight: 360,
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 40,
      fontSize: 16.5,
      lineHeight: 26,
      color: theme.text,
    },
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 10,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      backgroundColor: theme.soft,
    },
    tool: {
      width: 40,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 9,
    },
    toolText: { fontSize: 15, color: theme.muted, fontWeight: '600' },
  });
