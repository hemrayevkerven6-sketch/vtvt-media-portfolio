import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Icon } from '../Icon';
import { NoteList } from './NoteList';
import { NoteEditor } from './NoteEditor';
import {
  createNote,
  getNote,
  listCategories,
  listNotes,
  listTags,
  updateNote,
} from '../../lib/notes';
import type { Category, Note, NoteFilters, Tag } from '../../lib/types';
import { triggerRebuild } from '../../lib/deploy';

interface Props {
  session: Session;
  onOpenMenu: () => void;
}

const INITIAL_FILTERS: NoteFilters = {
  search: '',
  status: 'all',
  tagId: null,
  favoritesOnly: false,
  archived: false,
  sort: 'updated',
};

interface Toast {
  id: number;
  message: string;
  kind: 'info' | 'error';
}

export function NotesModule({ session, onOpenMenu }: Props) {
  const ownerId = session.user.id;
  const [filters, setFilters] = useState<NoteFilters>(INITIAL_FILTERS);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<Toast | null>(null);
  const [rebuilding, setRebuilding] = useState(false);

  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string, kind: 'info' | 'error' = 'info') => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, kind });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const loadTags = useCallback(async () => {
    try {
      setTags(await listTags());
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not load tags.', 'error');
    }
  }, [showToast]);

  const loadNotes = useCallback(async () => {
    try {
      const rows = await listNotes(filters);
      setNotes(rows);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not load notes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    void loadTags();
    void listCategories()
      .then(setCategories)
      .catch(() => undefined);
  }, [loadTags]);

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => {
      void loadNotes();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [loadNotes]);

  async function openNote(id: string) {
    try {
      setSelected(await getNote(id));
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open the note.', 'error');
    }
  }

  const createNew = useCallback(async () => {
    try {
      const note = await createNote(ownerId);
      setNotes((current) => [note, ...current]);
      setSelected(note);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not create a note.', 'error');
    }
  }, [ownerId, showToast]);

  // Ctrl/Cmd + N starts a new note from anywhere in the module.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        if (!selected) void createNew();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNew, selected]);

  // The installed-app shortcut (/?new=1) opens a blank note immediately.
  const quickCaptureHandled = useRef(false);
  useEffect(() => {
    if (quickCaptureHandled.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') !== '1') return;
    quickCaptureHandled.current = true;
    params.delete('new');
    const query = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    if (!selected) void createNew();
  }, [createNew, selected]);

  function handleSaved(note: Note) {
    setNotes((current) => {
      const exists = current.some((entry) => entry.id === note.id);
      if (!exists) return [note, ...current];
      return current.map((entry) => (entry.id === note.id ? note : entry));
    });
    setSelected((current) => (current && current.id === note.id ? note : current));
  }

  function handleDeleted(id: string) {
    setNotes((current) => current.filter((entry) => entry.id !== id));
    setSelected(null);
  }

  async function toggleFavorite(note: Note) {
    try {
      const updated = await updateNote(note.id, { is_favorite: !note.is_favorite });
      handleSaved({ ...updated, tags: note.tags });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update the note.', 'error');
    }
  }

  async function toggleArchive(note: Note) {
    try {
      const updated = await updateNote(note.id, { is_archived: !note.is_archived });
      setNotes((current) => current.filter((entry) => entry.id !== note.id));
      if (selected?.id === note.id) setSelected(null);
      showToast(note.is_archived ? 'Note restored.' : 'Note archived.');
      void updated;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not archive the note.', 'error');
    }
  }

  if (selected) {
    return (
      <>
        <NoteEditor
          note={selected}
          tags={tags}
          categories={categories}
          ownerId={ownerId}
          onClose={() => setSelected(null)}
          onSaved={handleSaved}
          onDuplicated={(copy) => {
            setNotes((current) => [copy, ...current]);
            setSelected(copy);
          }}
          onDeleted={handleDeleted}
          onTagsChanged={loadTags}
          onToast={showToast}
        />
        {toast && (
          <div className={`toast${toast.kind === 'error' ? ' toast--error' : ''}`} key={toast.id}>
            <Icon name={toast.kind === 'error' ? 'close' : 'check'} size={16} />
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <button className="icon-btn mobile-only" onClick={onOpenMenu} aria-label="Open menu">
          <Icon name="menu" />
        </button>
        <div>
          <div className="topbar__title">Notes</div>
          <div className="topbar__sub">
            {loading ? 'Loading…' : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`}
          </div>
        </div>
        <div className="topbar__actions">
          <button
            className="btn btn--sm"
            disabled={rebuilding}
            onClick={async () => {
              setRebuilding(true);
              try {
                await triggerRebuild();
                showToast('Site deployed. The journal is up to date.');
              } catch (error) {
                showToast(error instanceof Error ? error.message : 'Deploy failed.', 'error');
              } finally {
                setRebuilding(false);
              }
            }}
          >
            <Icon name="external" size={15} />
            {rebuilding ? 'Deploying…' : 'Deploy site'}
          </button>
          <button className="btn btn--primary btn--sm" onClick={() => void createNew()}>
            <Icon name="plus" size={15} />
            New note
          </button>
        </div>
      </header>

      <NoteList
        notes={notes}
        tags={tags}
        filters={filters}
        loading={loading}
        selectedId={null}
        onFilters={(patch) => setFilters((current) => ({ ...current, ...patch }))}
        onSelect={(id) => void openNote(id)}
        onToggleFavorite={(note) => void toggleFavorite(note)}
        onArchive={(note) => void toggleArchive(note)}
      />

      {toast && (
        <div className={`toast${toast.kind === 'error' ? ' toast--error' : ''}`} key={toast.id}>
          <Icon name={toast.kind === 'error' ? 'close' : 'check'} size={16} />
          {toast.message}
        </div>
      )}
    </>
  );
}
