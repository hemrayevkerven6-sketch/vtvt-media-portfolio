export type NoteStatus = 'private' | 'draft' | 'published';

export type NoteLanguage = 'en' | 'ro' | 'ru' | 'tr' | 'tk' | 'de';

export interface Tag {
  id: string;
  slug: string;
  name_en: string;
  name_ro: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_ro: string | null;
}

export interface Note {
  id: string;
  owner_id: string;
  slug: string;
  language: NoteLanguage;
  title: string;
  excerpt: string;
  content_html: string;
  content_md: string;
  cover_image_url: string | null;
  category_id: string | null;
  status: NoteStatus;
  is_favorite: boolean;
  is_archived: boolean;
  reading_minutes: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  tags: Tag[];
}

export type NoteSort = 'updated' | 'created' | 'title';

export interface NoteFilters {
  search: string;
  status: NoteStatus | 'all';
  tagId: string | null;
  favoritesOnly: boolean;
  archived: boolean;
  sort: NoteSort;
}

export const LANGUAGE_OPTIONS: { value: NoteLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'tk', label: 'Türkmen' },
  { value: 'de', label: 'Deutsch' },
  { value: 'ro', label: 'Română (Jurnal)' },
];
