import { supabase } from './supabase';
import type { Category, Note, NoteFilters, NoteLanguage, NoteStatus, Tag } from './types';

const NOTE_SELECT = `
  id, owner_id, slug, language, title, excerpt, content_html, content_md,
  cover_image_url, category_id, status, is_favorite, is_archived,
  reading_minutes, published_at, created_at, updated_at,
  note_tags ( tag:tags ( id, slug, name_en, name_ro ) )
`;

// The list never loads note bodies — that keeps opening the journal fast even
// with thousands of notes. The full row is fetched when a note is opened.
const NOTE_LIST_SELECT = `
  id, owner_id, slug, language, title, excerpt,
  cover_image_url, category_id, status, is_favorite, is_archived,
  reading_minutes, published_at, created_at, updated_at,
  note_tags ( tag:tags ( id, slug, name_en, name_ro ) )
`;

type Row = Record<string, unknown> & {
  note_tags?: { tag: Tag | null }[] | null;
};

function mapNote(row: Row, full = true): Note {
  const { note_tags: noteTags, ...rest } = row;
  const tags = (noteTags ?? [])
    .map((entry) => entry.tag)
    .filter((tag): tag is Tag => Boolean(tag));
  const note = { ...(rest as unknown as Note), tags };
  if (!full) {
    note.content_html = '';
    note.content_md = '';
  }
  return note;
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70);
}

export function buildSlug(title: string, date = new Date()): string {
  const day = date.toISOString().slice(0, 10);
  const base = slugify(title) || 'note';
  return `${day}-${base}`;
}

export async function listNotes(filters: NoteFilters): Promise<Note[]> {
  let query = supabase
    .from('notes')
    .select(NOTE_LIST_SELECT)
    .eq('is_archived', filters.archived)
    .limit(300);

  switch (filters.sort) {
    case 'created':
      query = query.order('created_at', { ascending: false });
      break;
    case 'title':
      query = query.order('title', { ascending: true });
      break;
    default:
      query = query.order('updated_at', { ascending: false });
  }

  if (filters.status !== 'all') query = query.eq('status', filters.status);
  if (filters.favoritesOnly) query = query.eq('is_favorite', true);

  const search = filters.search.trim();
  if (search) query = query.textSearch('search_vector', search, { type: 'websearch' });

  const { data, error } = await query;
  if (error) throw error;

  let notes = ((data ?? []) as unknown as Row[]).map((row) => mapNote(row, false));
  if (filters.tagId) notes = notes.filter((note) => note.tags.some((tag) => tag.id === filters.tagId));
  return notes;
}

export async function getNote(id: string): Promise<Note> {
  const { data, error } = await supabase.from('notes').select(NOTE_SELECT).eq('id', id).single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export async function createNote(ownerId: string, language: NoteLanguage = 'en'): Promise<Note> {
  const stamp = Date.now().toString(36).slice(-5);
  const slug = `${new Date().toISOString().slice(0, 10)}-untitled-${stamp}`;
  const { data, error } = await supabase
    .from('notes')
    .insert({ owner_id: ownerId, slug, language, title: '', status: 'private' })
    .select(NOTE_SELECT)
    .single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export interface NotePatch {
  title?: string;
  slug?: string;
  excerpt?: string;
  content_html?: string;
  content_md?: string;
  language?: NoteLanguage;
  status?: NoteStatus;
  cover_image_url?: string | null;
  category_id?: string | null;
  is_favorite?: boolean;
  is_archived?: boolean;
  reading_minutes?: number;
  published_at?: string | null;
}

export async function updateNote(id: string, patch: NotePatch): Promise<Note> {
  const { data, error } = await supabase
    .from('notes')
    .update(patch)
    .eq('id', id)
    .select(NOTE_SELECT)
    .single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await supabase.from('notes').delete().eq('id', id);
  if (error) throw error;
}

export async function duplicateNote(note: Note): Promise<Note> {
  const stamp = Date.now().toString(36).slice(-5);
  const { data, error } = await supabase
    .from('notes')
    .insert({
      owner_id: note.owner_id,
      slug: `${note.slug}-copy-${stamp}`,
      language: note.language,
      title: `${note.title || 'Untitled'} (copy)`,
      excerpt: note.excerpt,
      content_html: note.content_html,
      content_md: note.content_md,
      status: 'private',
      reading_minutes: note.reading_minutes,
    })
    .select(NOTE_SELECT)
    .single();
  if (error) throw error;

  const copy = mapNote(data as unknown as Row);
  if (note.tags.length) {
    const { error: tagError } = await supabase
      .from('note_tags')
      .insert(note.tags.map((tag) => ({ note_id: copy.id, tag_id: tag.id })));
    if (tagError) throw tagError;
    copy.tags = note.tags;
  }
  return copy;
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await supabase.from('tags').select('id, slug, name_en, name_ro').order('name_en');
  if (error) throw error;
  return (data ?? []) as Tag[];
}

export async function ensureTag(name: string, ownerId: string): Promise<Tag> {
  const slug = slugify(name) || `tag-${Date.now().toString(36)}`;
  const existing = await supabase.from('tags').select('id, slug, name_en, name_ro').eq('slug', slug).maybeSingle();
  if (existing.data) return existing.data as Tag;
  const { data, error } = await supabase
    .from('tags')
    .insert({ owner_id: ownerId, slug, name_en: name.trim() })
    .select('id, slug, name_en, name_ro')
    .single();
  if (error) throw error;
  return data as Tag;
}

export async function setNoteTags(noteId: string, tagIds: string[]): Promise<void> {
  const { error: deleteError } = await supabase.from('note_tags').delete().eq('note_id', noteId);
  if (deleteError) throw deleteError;
  if (!tagIds.length) return;
  const { error } = await supabase
    .from('note_tags')
    .insert(tagIds.map((tag_id) => ({ note_id: noteId, tag_id })));
  if (error) throw error;
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name_en, name_ro')
    .order('name_en');
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function ensureCategory(name: string, ownerId: string): Promise<Category> {
  const slug = slugify(name) || `category-${Date.now().toString(36)}`;
  const existing = await supabase
    .from('categories')
    .select('id, slug, name_en, name_ro')
    .eq('slug', slug)
    .maybeSingle();
  if (existing.data) return existing.data as Category;
  const { data, error } = await supabase
    .from('categories')
    .insert({ owner_id: ownerId, slug, name_en: name.trim() })
    .select('id, slug, name_en, name_ro')
    .single();
  if (error) throw error;
  return data as Category;
}

export async function saveRevision(note: Note, label?: string): Promise<void> {
  const { error } = await supabase.from('note_revisions').insert({
    note_id: note.id,
    title: note.title,
    content_html: note.content_html,
    content_md: note.content_md,
    label: label ?? 'Autosave',
  });
  if (error) throw error;
}

