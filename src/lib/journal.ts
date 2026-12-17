import seed from '../data/notes.seed.json';

type SeedShape = { tags: TagDef[]; notes: unknown[] };

// Written by scripts/sync-notes.mjs before a production build. When it is
// missing or empty, the committed seed notes are used instead.
const liveModules = import.meta.glob('../data/notes.live.json', { eager: true, import: 'default' });
const live = Object.values(liveModules)[0] as SeedShape | undefined;

export type NoteLang = 'en' | 'ro' | 'ru' | 'tr' | 'tk' | 'de';
export type SiteLang = 'en' | 'ro';

export interface TocEntry {
  id: string;
  text: string;
}

export interface Note {
  slug: string;
  lang: NoteLang;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  tags: string[];
  toc: TocEntry[];
  contentHtml: string;
  coverImage?: string;
  coverAlt?: string;
}

export interface TagDef {
  id: string;
  en: { name: string; slug: string };
  ro: { name: string; slug: string };
}

export interface TagWithCount extends TagDef {
  name: string;
  slug: string;
  count: number;
}

/** Posts hidden from the public journal (both languages share these slugs). */
const HIDDEN_NOTE_SLUGS = new Set(['2026-10-04-how-i-write-these-notes']);

const ALL_TAGS = ((live?.notes?.length ? live.tags : seed.tags) as TagDef[]);
const ALL_NOTES = ((live?.notes?.length ? live.notes : seed.notes) as unknown as Note[]).filter(
  (note) => !HIDDEN_NOTE_SLUGS.has(note.slug),
);

/** Languages shown in the international (English) journal. */
export const INTERNATIONAL_LANGS: Exclude<NoteLang, 'ro'>[] = ['en', 'ru', 'tr', 'tk', 'de'];

export const LANGUAGE_NAMES: Record<Exclude<NoteLang, 'ro'>, string> = {
  en: 'English',
  ru: 'Русский',
  tr: 'Türkçe',
  tk: 'Türkmen',
  de: 'Deutsch',
};

export const LANGUAGE_SHORT: Record<Exclude<NoteLang, 'ro'>, string> = {
  en: 'EN',
  ru: 'RU',
  tr: 'TR',
  tk: 'TK',
  de: 'DE',
};

function byDateDesc(a: Note, b: Note) {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title);
}

/** Notes belonging to one journal locale: Romanian journal gets `ro`, the rest gets everything else. */
export function notesFor(locale: SiteLang): Note[] {
  return ALL_NOTES.filter((n) => (locale === 'ro' ? n.lang === 'ro' : n.lang !== 'ro')).sort(
    byDateDesc,
  );
}

export function getNote(slug: string, locale: SiteLang): Note | undefined {
  return notesFor(locale).find((n) => n.slug === slug);
}

export function tagsFor(locale: SiteLang): TagWithCount[] {
  const notes = notesFor(locale);
  return ALL_TAGS.map((tag) => ({
    ...tag,
    name: tag[locale].name,
    slug: tag[locale].slug,
    count: notes.filter((n) => n.tags.includes(tag.id)).length,
  }))
    .filter((tag) => tag.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale === 'ro' ? 'ro' : 'en'));
}

export function tagById(id: string): TagDef | undefined {
  return ALL_TAGS.find((tag) => tag.id === id);
}

export function notesWithTag(tagId: string, locale: SiteLang): Note[] {
  return notesFor(locale).filter((n) => n.tags.includes(tagId));
}

/** Human-readable tag names for a note in the journal locale. */
export function noteTags(note: Note, locale: SiteLang) {
  return note.tags
    .map((id) => ALL_TAGS.find((t) => t.id === id))
    .filter((t): t is TagDef => Boolean(t))
    .map((t) => ({ id: t.id, name: t[locale].name, slug: t[locale].slug }));
}

const MONTHS: Record<SiteLang, { short: string[]; long: string[] }> = {
  en: {
    short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    long: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
  },
  ro: {
    short: [
      'ian.',
      'feb.',
      'mar.',
      'apr.',
      'mai',
      'iun.',
      'iul.',
      'aug.',
      'sept.',
      'oct.',
      'nov.',
      'dec.',
    ],
    long: [
      'ianuarie',
      'februarie',
      'martie',
      'aprilie',
      'mai',
      'iunie',
      'iulie',
      'august',
      'septembrie',
      'octombrie',
      'noiembrie',
      'decembrie',
    ],
  },
};

export function formatDate(iso: string, locale: SiteLang, style: 'short' | 'long' = 'short') {
  const [year, month, day] = iso.split('-').map(Number);
  const months = MONTHS[locale][style];
  return `${day} ${months[month - 1]} ${year}`;
}

export interface JournalStrings {
  indexTitle: string;
  indexSubtitle: string;
  allTags: string;
  readNote: string;
  allNotes: string;
  minRead: (n: number) => string;
  onThisPage: string;
  taggedTitle: (tag: string) => string;
  taggedSubtitle: string;
  language: string;
  allLanguages: string;
  emptyLanguage: string;
  empty: string;
  backToJournal: string;
}

export const JOURNAL: Record<SiteLang, JournalStrings> = {
  en: {
    indexTitle: 'Learning journal',
    indexSubtitle:
      'Short notes on what I study, build and learn — mostly written the same day.',
    allTags: 'All tags',
    readNote: 'Read note',
    allNotes: 'All notes',
    minRead: (n) => `${n}min read`,
    onThisPage: 'On this page',
    taggedTitle: (tag) => `Notes tagged “${tag}”`,
    taggedSubtitle: 'Everything I have written about this topic.',
    language: 'Language',
    allLanguages: 'All',
    emptyLanguage: 'No notes in this language yet.',
    empty: 'No notes yet. The first one is on its way.',
    backToJournal: 'Back to the journal',
  },
  ro: {
    indexTitle: 'Jurnal de învățare',
    indexSubtitle:
      'Notițe scurte despre ce studiez, construiesc și învăț — de obicei scrise în aceeași zi.',
    allTags: 'Toate etichetele',
    readNote: 'Citește',
    allNotes: 'Toate notițele',
    minRead: (n) => `${n}min de citit`,
    onThisPage: 'Cuprins',
    taggedTitle: (tag) => `Notițe cu eticheta “${tag}”`,
    taggedSubtitle: 'Tot ce am scris despre acest subiect.',
    language: 'Limba',
    allLanguages: 'Toate',
    emptyLanguage: 'Încă nu există notițe în această limbă.',
    empty: 'Încă nu există notițe. Prima este pe drum.',
    backToJournal: 'Înapoi la jurnal',
  },
};

/** Base path for a journal locale, e.g. "/blog" or "/ro/blog". */
export function journalBase(locale: SiteLang): string {
  return locale === 'ro' ? '/ro/blog' : '/blog';
}
