import { marked } from 'marked';
import { db } from './supabase';

export type NoteStatus = 'private' | 'draft' | 'published';

export interface Tag {
  id: string;
  slug: string;
  name_en: string;
}

export interface Note {
  id: string;
  owner_id: string;
  slug: string;
  language: string;
  title: string;
  excerpt: string;
  content_md: string;
  content_html: string;
  status: NoteStatus;
  is_favorite: boolean;
  cover_image_url: string | null;
  reading_minutes: number;
  updated_at: string;
  tags: Tag[];
}

const LIST_SELECT = `
  id, owner_id, slug, language, title, excerpt, status, is_favorite,
  cover_image_url, reading_minutes, updated_at,
  note_tags ( tag:tags ( id, slug, name_en ) )
`;

const FULL_SELECT = `${LIST_SELECT}, content_md, content_html`;

type Row = Record<string, unknown> & {
  note_tags?: { tag: Tag | null }[] | null;
};

function mapNote(row: Row): Note {
  const { note_tags: noteTags, ...rest } = row;
  const tags = (noteTags ?? []).map((entry) => entry.tag).filter((tag): tag is Tag => Boolean(tag));
  return { ...(rest as unknown as Note), tags };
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

export function buildSlug(title: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return `${day}-${slugify(title) || 'note'}`;
}

export function markdownToHtml(markdown: string): string {
  const html = marked.parse(markdown, { async: false, gfm: true, breaks: false }) as string;
  return html.trim();
}

export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function readingMinutes(markdown: string): number {
  const words = plainText(markdown).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function buildExcerpt(markdown: string, max = 170): string {
  const text = plainText(markdown);
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

function safeSearch(term: string): string {
  return term.replace(/[%,()\\]/g, ' ').trim();
}

export async function listNotes(search: string, status: NoteStatus | 'all'): Promise<Note[]> {
  let query = db()
    .from('notes')
    .select(LIST_SELECT)
    .eq('is_archived', false)
    .order('updated_at', { ascending: false })
    .limit(200);

  if (status !== 'all') query = query.eq('status', status);

  const term = safeSearch(search);
  if (term) query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%,content_md.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(mapNote);
}

export async function getNote(id: string): Promise<Note> {
  const { data, error } = await db().from('notes').select(FULL_SELECT).eq('id', id).single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export async function createNote(ownerId: string): Promise<Note> {
  const stamp = Date.now().toString(36).slice(-5);
  const slug = `${new Date().toISOString().slice(0, 10)}-untitled-${stamp}`;
  const { data, error } = await db()
    .from('notes')
    .insert({ owner_id: ownerId, slug, language: 'en', title: '', status: 'private' })
    .select(FULL_SELECT)
    .single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export interface NotePatch {
  title?: string;
  slug?: string;
  excerpt?: string;
  content_md?: string;
  content_html?: string;
  status?: NoteStatus;
  reading_minutes?: number;
  published_at?: string | null;
  is_favorite?: boolean;
}

export async function updateNote(id: string, patch: NotePatch): Promise<Note> {
  const { data, error } = await db()
    .from('notes')
    .update(patch)
    .eq('id', id)
    .select(FULL_SELECT)
    .single();
  if (error) throw error;
  return mapNote(data as unknown as Row);
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await db().from('notes').delete().eq('id', id);
  if (error) throw error;
}

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await db().from('tags').select('id, slug, name_en').order('name_en');
  if (error) throw error;
  return (data ?? []) as Tag[];
}

export async function ensureTag(name: string, ownerId: string): Promise<Tag> {
  const slug = slugify(name) || `tag-${Date.now().toString(36)}`;
  const existing = await db().from('tags').select('id, slug, name_en').eq('slug', slug).maybeSingle();
  if (existing.data) return existing.data as Tag;
  const { data, error } = await db()
    .from('tags')
    .insert({ owner_id: ownerId, slug, name_en: name.trim() })
    .select('id, slug, name_en')
    .single();
  if (error) throw error;
  return data as Tag;
}

export async function setNoteTags(noteId: string, tagIds: string[]): Promise<void> {
  const { error: deleteError } = await db().from('note_tags').delete().eq('note_id', noteId);
  if (deleteError) throw deleteError;
  if (!tagIds.length) return;
  const { error } = await db()
    .from('note_tags')
    .insert(tagIds.map((tag_id) => ({ note_id: noteId, tag_id })));
  if (error) throw error;
}
