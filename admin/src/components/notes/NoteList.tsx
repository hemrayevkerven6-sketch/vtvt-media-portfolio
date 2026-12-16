import { useEffect, useRef } from 'react';
import { Icon } from '../Icon';
import type { Note, NoteFilters, NoteSort, NoteStatus, Tag } from '../../lib/types';

interface Props {
  notes: Note[];
  tags: Tag[];
  filters: NoteFilters;
  loading: boolean;
  selectedId: string | null;
  onFilters: (patch: Partial<NoteFilters>) => void;
  onSelect: (id: string) => void;
  onToggleFavorite: (note: Note) => void;
  onArchive: (note: Note) => void;
}

const STATUS: { value: NoteStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'private', label: 'Private' },
];

function relative(date: string): string {
  const then = new Date(date).getTime();
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function NoteList({
  notes,
  tags,
  filters,
  loading,
  selectedId,
  onFilters,
  onSelect,
  onToggleFavorite,
  onArchive,
}: Props) {
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.current?.focus();
        searchInput.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="content">
      <div className="notes-toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            ref={searchInput}
            className="input"
            type="search"
            placeholder="Search notes…  (Ctrl+K)"
            value={filters.search}
            onChange={(event) => onFilters({ search: event.target.value })}
          />
        </div>

        <div className="chips">
          {STATUS.map((item) => (
            <button
              key={item.value}
              className={`chip${filters.status === item.value ? ' chip--active' : ''}`}
              onClick={() => onFilters({ status: item.value })}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          className={`chip${filters.favoritesOnly ? ' chip--active' : ''}`}
          onClick={() => onFilters({ favoritesOnly: !filters.favoritesOnly })}
          title="Favourites only"
        >
          <Icon name="star" size={13} />
          Favourites
        </button>

        <button
          className={`chip${filters.archived ? ' chip--active' : ''}`}
          onClick={() => onFilters({ archived: !filters.archived })}
          title="Show archived notes"
        >
          <Icon name="archive" size={13} />
          Archive
        </button>

        {tags.length > 0 && (
          <select
            className="select"
            style={{ width: 'auto' }}
            value={filters.tagId ?? ''}
            onChange={(event) => onFilters({ tagId: event.target.value || null })}
            aria-label="Filter by tag"
          >
            <option value="">All tags</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name_en}
              </option>
            ))}
          </select>
        )}

        <select
          className="select"
          style={{ width: 'auto' }}
          value={filters.sort}
          onChange={(event) => onFilters({ sort: event.target.value as NoteSort })}
          aria-label="Sort notes"
        >
          <option value="updated">Recently edited</option>
          <option value="created">Newest first</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      {loading ? (
        <div className="empty">Loading notes…</div>
      ) : notes.length === 0 ? (
        <div className="empty">
          <Icon name="note" size={26} />
          <strong>No notes here yet</strong>
          <div className="small">
            {filters.search || filters.tagId || filters.status !== 'all'
              ? 'Try clearing the filters, or start a new note.'
              : 'Start with one thought. Everything else can come later.'}
          </div>
        </div>
      ) : (
        <div className="note-list">
          {notes.map((note) => (
            <div
              key={note.id}
              role="button"
              tabIndex={0}
              className={`note-row${selectedId === note.id ? ' note-row--active' : ''}`}
              onClick={() => onSelect(note.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onSelect(note.id);
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div className="note-row__title">
                  {note.is_favorite && <Icon name="star" size={14} className="star" />}
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {note.title.trim() || 'Untitled note'}
                  </span>
                </div>
                <div className="note-row__excerpt">
                  {note.excerpt || 'No excerpt yet — start writing and it will appear here.'}
                </div>
                <div className="note-row__meta">
                  <span className={`status status--${note.status}`}>{note.status}</span>
                  <span>{note.language.toUpperCase()}</span>
                  <span>·</span>
                  <span>{relative(note.updated_at)}</span>
                  {note.tags.slice(0, 3).map((tag) => (
                    <span key={tag.id} className="muted">
                      #{tag.name_en}
                    </span>
                  ))}
                </div>
              </div>

              <div className="note-row__side">
                <button
                  className="icon-btn"
                  title={note.is_favorite ? 'Remove from favourites' : 'Add to favourites'}
                  aria-label="Toggle favourite"
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleFavorite(note);
                  }}
                >
                  <Icon name="star" size={16} className={note.is_favorite ? 'star' : undefined} />
                </button>
                <button
                  className="icon-btn"
                  title={note.is_archived ? 'Unarchive' : 'Archive'}
                  aria-label="Toggle archive"
                  onClick={(event) => {
                    event.stopPropagation();
                    onArchive(note);
                  }}
                >
                  <Icon name="archive" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
