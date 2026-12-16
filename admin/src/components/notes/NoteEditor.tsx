import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { Icon } from '../Icon';
import { EditorToolbar } from './EditorToolbar';
import {
  buildSlug,
  deleteNote,
  duplicateNote,
  ensureCategory,
  ensureTag,
  saveRevision,
  setNoteTags,
  updateNote,
} from '../../lib/notes';
import {
  buildExcerpt,
  htmlToMarkdown,
  markdownToHtml,
  plainText,
  readingMinutes,
  sanitizeHtml,
} from '../../lib/markdown';
import {
  PRIVATE_PREFIX,
  copyToPublic,
  coverPath,
  isPrivateCover,
  publishNoteImages,
  refreshPrivateImages,
  resolveCoverUrl,
  uploadImage,
} from '../../lib/storage';
import type { Category, Note, NoteLanguage, NoteStatus, Tag } from '../../lib/types';
import { LANGUAGE_OPTIONS } from '../../lib/types';
import { triggerRebuild } from '../../lib/deploy';

const lowlight = createLowlight(common);

const NoteImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      dataPath: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-path'),
        renderHTML: (attributes) =>
          attributes.dataPath ? { 'data-path': attributes.dataPath as string } : {},
      },
    };
  },
});

const TEMPLATE = `
<h2>What I learned</h2><p></p>
<h2>Explanation</h2><p></p>
<h2>Why it is important</h2><p></p>
<h2>Key concepts</h2><p></p>
<h2>Practical examples</h2><p></p>
<h2>Images and references</h2><p></p>
<h2>Personal observations</h2><p></p>
<h2>What I need to learn next</h2><p></p>
`.trim();

interface Draft {
  title: string;
  excerpt: string;
  contentHtml: string;
  contentMd: string;
  language: NoteLanguage;
  slug: string;
  cover: string | null;
  categoryId: string | null;
  status: NoteStatus;
  isFavorite: boolean;
  isArchived: boolean;
  tagIds: string[];
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface Props {
  note: Note;
  tags: Tag[];
  categories: Category[];
  ownerId: string;
  onClose: () => void;
  onSaved: (note: Note) => void;
  onDuplicated: (note: Note) => void;
  onDeleted: (id: string) => void;
  onTagsChanged: () => Promise<void>;
  onToast: (message: string, kind?: 'info' | 'error') => void;
}

function draftFromNote(note: Note): Draft {
  return {
    title: note.title,
    excerpt: note.excerpt,
    contentHtml: note.content_html,
    contentMd: note.content_md,
    language: note.language,
    slug: note.slug,
    cover: note.cover_image_url,
    categoryId: note.category_id,
    status: note.status,
    isFavorite: note.is_favorite,
    isArchived: note.is_archived,
    tagIds: note.tags.map((tag) => tag.id),
  };
}

export function NoteEditor({
  note,
  tags,
  categories,
  ownerId,
  onClose,
  onSaved,
  onDuplicated,
  onDeleted,
  onTagsChanged,
  onToast,
}: Props) {
  const [draft, setDraft] = useState<Draft>(() => draftFromNote(note));
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [mode, setMode] = useState<'rich' | 'markdown' | 'preview'>('rich');
  const [markdown, setMarkdown] = useState('');
  const [busy, setBusy] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [recovered, setRecovered] = useState<Draft | null>(null);

  const draftRef = useRef(draft);
  draftRef.current = draft;

  const dirty = useRef(false);
  const hydrating = useRef(true);
  const noteIdRef = useRef(note.id);
  const imageInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const insertFilesRef = useRef<(files: FileList | null) => boolean>(() => false);
  const backupKey = `kerven:draft:${note.id}`;

  const publicBase = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) ?? 'https://vtvt-media-portfolio.pages.dev';
  const publicPath = `${publicBase}${draft.language === 'ro' ? '/ro/blog' : '/blog'}/${draft.slug}/`;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, heading: { levels: [1, 2, 3] } }),
      CodeBlockLowlight.configure({ lowlight }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }),
      NoteImage.configure({ inline: false, allowBase64: false }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: 'Write freely, or insert the learning template…' }),
    ],
    content: note.content_html,
    editorProps: {
      attributes: {
        class: 'tiptap',
      },
      handlePaste: (_view, event) => insertFilesRef.current(event.clipboardData?.files ?? null),
      handleDrop: (_view, event) => insertFilesRef.current(event.dataTransfer?.files ?? null),
    },
    onUpdate: ({ editor: instance }) => {
      if (hydrating.current) return;
      dirty.current = true;
      const html = instance.getHTML();
      setDraft((current) => ({
        ...current,
        contentHtml: html,
        contentMd: htmlToMarkdown(html),
      }));
    },
  });

  // Load a different note into the editor.
  useEffect(() => {
    if (noteIdRef.current === note.id) return;
    noteIdRef.current = note.id;
    hydrating.current = true;
    dirty.current = false;
    setDraft(draftFromNote(note));
    setMode('rich');
    setSaveState('idle');
    setMarkdown('');
    setShowDelete(false);
    editor?.commands.setContent(note.content_html, false);
    void refreshPrivateImages(note.content_html).then((html) => {
      if (html !== note.content_html) {
        editor?.commands.setContent(html, false);
        setDraft((current) => ({ ...current, contentHtml: html, contentMd: htmlToMarkdown(html) }));
      }
      hydrating.current = false;
    });
  }, [note, editor]);

  // First mount: refresh signed image URLs.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const html = await refreshPrivateImages(note.content_html);
      if (cancelled) return;
      if (html !== note.content_html) {
        editor?.commands.setContent(html, false);
        setDraft((current) => ({ ...current, contentHtml: html, contentMd: htmlToMarkdown(html) }));
      }
      hydrating.current = false;
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resolve the cover (private covers use signed URLs).
  useEffect(() => {
    let cancelled = false;
    void resolveCoverUrl(draft.cover).then((url) => {
      if (!cancelled) setCoverUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [draft.cover]);

  const saveNow = useCallback(async (): Promise<Note | null> => {
    if (!dirty.current) return null;
    setSaveState('saving');
    const current = draftRef.current;
    const html = current.contentHtml;
    const title = current.title.trim();
    const slug =
      current.slug.includes('untitled') && title ? buildSlug(title) : current.slug || buildSlug(title);

    try {
      const saved = await updateNote(note.id, {
        title,
        slug,
        excerpt: current.excerpt.trim() || buildExcerpt(html),
        content_html: html,
        content_md: htmlToMarkdown(html),
        language: current.language,
        reading_minutes: readingMinutes(html),
        category_id: current.categoryId,
        cover_image_url: current.cover,
        is_favorite: current.isFavorite,
        is_archived: current.isArchived,
      });
      await setNoteTags(note.id, current.tagIds);
      dirty.current = false;
      setSaveState('saved');
      setLastSavedAt(new Date().toISOString());
      try {
        localStorage.removeItem(backupKey);
      } catch {
        /* private mode */
      }
      const withTags: Note = {
        ...saved,
        tags: tags.filter((tag) => current.tagIds.includes(tag.id)),
      };
      setDraft((value) => ({ ...value, slug }));
      onSaved(withTags);
      return withTags;
    } catch (error) {
      setSaveState('error');
      onToast(error instanceof Error ? error.message : 'Could not save the note.', 'error');
      return null;
    }
  }, [backupKey, note.id, onSaved, onToast, tags]);

  const saveRef = useRef(saveNow);
  saveRef.current = saveNow;

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Paste or drop an image straight into the note (screenshots included).
  insertFilesRef.current = (files) => {
    if (!files || files.length === 0) return false;
    const images = Array.from(files).filter((file) => file.type.startsWith('image/'));
    if (!images.length) return false;

    void (async () => {
      for (const file of images) {
        try {
          const { path, url } = await uploadImage(file, ownerId, note.id);
          editorRef.current
            ?.chain()
            .focus()
            .insertContent({ type: 'image', attrs: { src: url, alt: file.name, dataPath: path } })
            .run();
        } catch (error) {
          onToast(error instanceof Error ? error.message : 'Image upload failed.', 'error');
        }
      }
    })();

    return true;
  };

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // Leaving the editor must never drop the last ~1 second of typing.
  useEffect(
    () => () => {
      if (dirty.current) void saveRef.current();
    },
    [],
  );

  // Local backup on every change, so a crash or dead battery is recoverable.
  useEffect(() => {
    if (hydrating.current || !dirty.current) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(backupKey, JSON.stringify({ savedAt: Date.now(), draft: draftRef.current }));
      } catch {
        /* storage full or private mode */
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft, backupKey]);

  // Offer a local backup when it is newer than the stored note.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(backupKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { savedAt: number; draft: Draft };
      if (parsed?.draft && parsed.savedAt > Date.parse(note.updated_at) + 1500) {
        setRecovered(parsed.draft);
      }
    } catch {
      /* ignore malformed backups */
    }
  }, [backupKey, note.updated_at]);

  function restoreBackup() {    if (!recovered) return;
    hydrating.current = true;
    setDraft(recovered);
    setMarkdown(recovered.contentMd);
    editor?.commands.setContent(recovered.contentHtml, false);
    dirty.current = true;
    hydrating.current = false;
    setRecovered(null);
    onToast('Recovered the unsaved version from this device.');
  }

  function discardBackup() {
    try {
      localStorage.removeItem(backupKey);
    } catch {
      /* ignore */
    }
    setRecovered(null);
  }

  async function handleClose() {
    if (dirty.current) {
      const saved = await saveNow();
      if (!saved && dirty.current) return;
    }

    const current = draftRef.current;
    const empty = !current.title.trim() && !plainText(current.contentHtml) && !current.cover;
    if (empty && note.slug.includes('untitled')) {
      try {
        await deleteNote(note.id);
        onDeleted(note.id);
      } catch {
        /* ignore: an empty note is harmless */
      }
    }

    onClose();
  }

  async function handleDuplicate() {
    setBusy(true);
    try {
      const saved = await saveNow();
      const copy = await duplicateNote(saved ?? note);
      onDuplicated(copy);
      onToast('Note duplicated.');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not duplicate the note.', 'error');
    } finally {
      setBusy(false);
    }
  }

  // A blank note starts typing immediately — important on a phone.
  useEffect(() => {
    if (note.title.trim() || plainText(note.content_html).trim()) return undefined;
    const timer = window.setTimeout(() => titleInput.current?.focus(), 150);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ctrl/Cmd + S saves immediately.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Autosave.
  useEffect(() => {
    if (hydrating.current || !dirty.current) return;
    setSaveState('saving');
    const timer = setTimeout(() => {
      void saveRef.current();
    }, 900);
    return () => clearTimeout(timer);
  }, [draft]);

  function patchDraft(patch: Partial<Draft>) {
    dirty.current = true;
    setDraft((current) => ({ ...current, ...patch }));
  }

  function switchMode(next: 'rich' | 'markdown' | 'preview') {
    if (next === mode) return;
    if (mode === 'markdown') {
      const html = markdownToHtml(markdown);
      editor?.commands.setContent(html, false);
      setDraft((current) => ({ ...current, contentHtml: html, contentMd: markdown }));
    }
    if (next === 'markdown') {
      setMarkdown(draftRef.current.contentMd || htmlToMarkdown(draftRef.current.contentHtml));
    }
    setMode(next);
  }

  async function addTagByName(value: string) {
    const name = value.trim();
    if (!name) return;
    setBusy(true);
    try {
      const tag = await ensureTag(name, ownerId);
      await onTagsChanged();
      if (!draftRef.current.tagIds.includes(tag.id)) {
        patchDraft({ tagIds: [...draftRef.current.tagIds, tag.id] });
      }
      setNewTag('');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not create the tag.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function addCategory() {
    const name = window.prompt('New category name');
    if (!name?.trim()) return;
    try {
      const category = await ensureCategory(name, ownerId);
      patchDraft({ categoryId: category.id });
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not create the category.', 'error');
    }
  }

  async function handleInlineImage(file: File) {
    if (!editor) return;
    try {
      const { path, url } = await uploadImage(file, ownerId, note.id);
      editor
        .chain()
        .focus()
        .insertContent({ type: 'image', attrs: { src: url, alt: file.name, dataPath: path } })
        .run();
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Upload failed.', 'error');
    }
  }

  async function handleCover(file: File) {
    try {
      const uploaded = await uploadImage(file, ownerId, note.id);
      patchDraft({ cover: `${PRIVATE_PREFIX}${uploaded.path}` });
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Cover upload failed.', 'error');
    }
  }

  async function changeStatus(next: NoteStatus) {
    setBusy(true);
    try {
      await saveNow();
      const current = draftRef.current;

      if (next === 'published') {
        const { html } = await publishNoteImages(current.contentHtml, ownerId, note.id);
        let cover = current.cover;
        if (cover && isPrivateCover(cover)) {
          cover = await copyToPublic(coverPath(cover), ownerId, note.id);
        }
        const saved = await updateNote(note.id, {
          status: 'published',
          published_at: new Date().toISOString(),
          content_html: html,
          cover_image_url: cover,
        });
        editor?.commands.setContent(html, false);
        setDraft((value) => ({
          ...value,
          status: 'published',
          contentHtml: html,
          contentMd: htmlToMarkdown(html),
          cover,
        }));
        onSaved({ ...saved, tags: tags.filter((tag) => current.tagIds.includes(tag.id)) });
        onToast('Published — updating the public site…');
        void triggerRebuild()
          .then(() => onToast('Site updated. The note is live in the journal.'))
          .catch((deployError) =>
            onToast(
              `Published, but the site did not update: ${
                deployError instanceof Error ? deployError.message : 'unknown error'
              }`,
              'error',
            ),
          );
      } else {
        const saved = await updateNote(note.id, { status: next, published_at: null });
        setDraft((value) => ({ ...value, status: next }));
        onSaved({ ...saved, tags: tags.filter((tag) => current.tagIds.includes(tag.id)) });
        onToast(next === 'draft' ? 'Moved to drafts.' : 'Note is private.');
      }
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not change the status.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteNote(note.id);
      onDeleted(note.id);
      onToast('Note deleted.');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not delete the note.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function saveVersion() {
    setBusy(true);
    try {
      const saved = await saveNow();
      await saveRevision(saved ?? note, 'Manual snapshot');
      onToast('Snapshot saved.');
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not save a snapshot.', 'error');
    } finally {
      setBusy(false);
    }
  }

  const selectedTags = useMemo(
    () => tags.filter((tag) => draft.tagIds.includes(tag.id)),
    [tags, draft.tagIds],
  );

  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => void handleClose()} aria-label="Back to notes">
          <Icon name="arrowLeft" />
        </button>
        <div style={{ minWidth: 0 }}>
          <div className="topbar__title" style={{ fontSize: 16 }}>
            {draft.title.trim() || 'Untitled note'}
          </div>
          <div className="topbar__sub">
            {draft.status === 'published' ? 'Published' : draft.status === 'draft' ? 'Draft' : 'Private'} ·{' '}
            {draft.language.toUpperCase()}
          </div>
        </div>

        <div className="topbar__actions">
          <span className="small muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              className={`dot${saveState === 'saving' ? ' dot--saving' : saveState === 'error' ? ' dot--error' : saveState === 'saved' ? ' dot--saved' : ''}`}
            />
            {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Save failed' : saveState === 'saved' ? 'Saved' : 'Idle'}
          </span>

          {draft.status === 'published' && (
            <a className="btn btn--ghost btn--sm desktop-only" href={publicPath} target="_blank" rel="noreferrer">
              <Icon name="external" size={15} />
              View live
            </a>
          )}

          <button className="btn btn--sm" onClick={() => void saveVersion()} disabled={busy}>
            <Icon name="check" size={15} />
            Save
          </button>

          {draft.status === 'published' ? (
            <button className="btn btn--sm" onClick={() => void changeStatus('draft')} disabled={busy}>
              Unpublish
            </button>
          ) : (
            <button className="btn btn--primary btn--sm" onClick={() => void changeStatus('published')} disabled={busy}>
              <Icon name="arrowRight" size={15} />
              Publish
            </button>
          )}
        </div>
      </header>

      <div className="content">
        {recovered && (
          <div className="panel" style={{ marginBottom: 16, borderColor: 'var(--brand-300)' }}>
            <div className="panel__title">Unsaved version found</div>
            <p className="small muted" style={{ margin: '0 0 10px' }}>
              This device has a newer copy of this note that was not saved to the server.
            </p>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn--primary btn--sm" onClick={restoreBackup}>
                Restore it
              </button>
              <button className="btn btn--ghost btn--sm" onClick={discardBackup}>
                Discard
              </button>
            </div>
          </div>
        )}
        <div className="editor-layout">
          <div className="editor-main">
            <input
              ref={titleInput}
              className="editor-title"
              value={draft.title}
              placeholder="Note title"
              onChange={(event) => patchDraft({ title: event.target.value })}
            />
            <textarea
              className="editor-summary"
              value={draft.excerpt}
              placeholder="Short summary for the journal card (optional)"
              rows={2}
              onChange={(event) => patchDraft({ excerpt: event.target.value })}
            />

            <div className="editor-head">
              <div className="chips">
                <button
                  className={`chip${mode === 'rich' ? ' chip--active' : ''}`}
                  onClick={() => switchMode('rich')}
                >
                  Rich text
                </button>
                <button
                  className={`chip${mode === 'markdown' ? ' chip--active' : ''}`}
                  onClick={() => switchMode('markdown')}
                >
                  Markdown
                </button>
                <button
                  className={`chip${mode === 'preview' ? ' chip--active' : ''}`}
                  onClick={() => switchMode('preview')}
                >
                  <Icon name="eye" size={13} />
                  Preview
                </button>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    const confirmInsert =
                      !editor || editor.isEmpty || window.confirm('Insert the learning template below the current text?');
                    if (!confirmInsert) return;
                    editor?.chain().focus().insertContent(TEMPLATE).run();
                  }}
                >
                  <Icon name="sparkles" size={14} />
                  Template
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => imageInput.current?.click()}>
                  <Icon name="image" size={14} />
                  Image
                </button>
              </div>
            </div>

            {mode === 'rich' && <EditorToolbar editor={editor} onImage={() => imageInput.current?.click()} onTemplate={() => editor?.chain().focus().insertContent(TEMPLATE).run()} />}

            <div className="tiptap-wrap">
              {mode === 'rich' && <EditorContent editor={editor} />}

              {mode === 'markdown' && (
                <textarea
                  className="textarea"
                  style={{ minHeight: 460, fontFamily: 'var(--font-mono)', fontSize: 13.5, lineHeight: 1.7 }}
                  value={markdown}
                  onChange={(event) => {
                    const value = event.target.value;
                    setMarkdown(value);
                    patchDraft({ contentMd: value, contentHtml: markdownToHtml(value) });
                  }}
                />
              )}

              {mode === 'preview' && (
                <div
                  className="tiptap"
                  // Preview is sanitized before rendering.
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(draft.contentHtml) }}
                />
              )}
            </div>

            <div className="editor-foot">
              <span>{readingMinutes(draft.contentHtml)} min read</span>
              <span>·</span>
              <span>{draft.contentHtml.length.toLocaleString()} characters</span>
              {lastSavedAt && (
                <>
                  <span>·</span>
                  <span>
                    Saved{' '}
                    {new Date(lastSavedAt).toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              )}
              <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {saveState === 'error' && (
                  <button className="btn btn--danger btn--sm" onClick={() => void saveNow()}>
                    Retry save
                  </button>
                )}
                <span className="desktop-only">
                  <span className="kbd">Ctrl</span> + <span className="kbd">S</span> to save
                </span>
              </span>
            </div>
          </div>

          <aside className="rail">
            <section className="panel">
              <div className="panel__title">Status</div>
              <div className="seg" role="group" aria-label="Status">
                {(['private', 'draft', 'published'] as NoteStatus[]).map((status) => (
                  <button
                    key={status}
                    aria-pressed={draft.status === status}
                    onClick={() => void changeStatus(status)}
                    disabled={busy}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel__title">Details</div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label className="field__label" htmlFor="language">
                  Language
                </label>
                <select
                  id="language"
                  className="select"
                  value={draft.language}
                  onChange={(event) => patchDraft({ language: event.target.value as NoteLanguage })}
                >
                  {LANGUAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field" style={{ marginBottom: 12 }}>
                <label className="field__label" htmlFor="slug">
                  Slug
                </label>
                <input
                  id="slug"
                  className="input"
                  value={draft.slug}
                  onChange={(event) => patchDraft({ slug: event.target.value })}
                />
                <span className="small muted" style={{ wordBreak: 'break-all' }}>
                  {publicPath}
                </span>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="category">
                  Category
                </label>
                <select
                  id="category"
                  className="select"
                  value={draft.categoryId ?? ''}
                  onChange={(event) => patchDraft({ categoryId: event.target.value || null })}
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name_en}
                    </option>
                  ))}
                </select>
                <button className="btn btn--ghost btn--sm" onClick={() => void addCategory()}>
                  <Icon name="plus" size={14} />
                  New category
                </button>
              </div>
            </section>

            <section className="panel">
              <div className="panel__title">Cover</div>
              {coverUrl ? (
                <>
                  <img className="cover" src={coverUrl} alt="" />
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button className="btn btn--sm" onClick={() => coverInput.current?.click()}>
                      Replace
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => patchDraft({ cover: null })}>
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <button className="cover-empty" onClick={() => coverInput.current?.click()}>
                  <Icon name="image" size={20} />
                  Add a cover photo
                </button>
              )}
            </section>

            <section className="panel">
              <div className="panel__title">Tags</div>
              <div className="chips" style={{ marginBottom: 10 }}>
                {tags.map((tag) => {
                  const active = draft.tagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      className={`chip${active ? ' chip--active' : ''}`}
                      onClick={() =>
                        patchDraft({
                          tagIds: active
                            ? draft.tagIds.filter((id) => id !== tag.id)
                            : [...draft.tagIds, tag.id],
                        })
                      }
                    >
                      #{tag.name_en}
                    </button>
                  );
                })}
                {tags.length === 0 && <span className="small muted">No tags yet.</span>}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  placeholder="New tag"
                  value={newTag}
                  onChange={(event) => setNewTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void addTagByName(newTag);
                    }
                  }}
                />
                <button className="btn btn--sm" onClick={() => void addTagByName(newTag)} disabled={busy || !newTag.trim()}>
                  Add
                </button>
              </div>
              {selectedTags.length > 0 && (
                <p className="small muted" style={{ marginTop: 8 }}>
                  {selectedTags.length} selected
                </p>
              )}
            </section>

            <section className="panel">
              <div className="panel__title">Actions</div>
              <button className="btn btn--sm" onClick={() => void handleDuplicate()} disabled={busy}>
                <Icon name="plus" size={14} />
                Duplicate note
              </button>
            </section>

            <section className="panel">
              <div className="panel__title">Danger zone</div>
              {showDelete ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p className="small muted" style={{ margin: 0 }}>
                    Delete “{draft.title.trim() || 'Untitled note'}” permanently?
                  </p>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn--danger btn--sm" onClick={() => void handleDelete()} disabled={busy}>
                      Delete
                    </button>
                    <button className="btn btn--ghost btn--sm" onClick={() => setShowDelete(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button className="btn btn--danger btn--sm" onClick={() => setShowDelete(true)}>
                  <Icon name="trash" size={14} />
                  Delete note
                </button>
              )}
            </section>
          </aside>
        </div>
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleInlineImage(file);
          event.target.value = '';
        }}
      />
      <input
        ref={coverInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleCover(file);
          event.target.value = '';
        }}
      />
    </>
  );
}
