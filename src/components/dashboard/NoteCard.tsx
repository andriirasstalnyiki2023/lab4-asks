import { Edit3, Link2, Pin, Trash2 } from 'lucide-react';
import type { Category, Note, ViewMode } from '../../types/note';
import { getPlainTextExcerpt } from '../../utils/filterNotes';
import { formatRelativeTime } from '../../utils/formatDate';

interface NoteCardProps {
  note: Note;
  category: Category | undefined;
  viewMode: ViewMode;
  backlinkCount?: number;
  onOpen: (note: Note) => void;
  onTogglePin: (noteId: string) => void;
  onDelete: (note: Note) => void;
  onTagClick: (tag: string) => void;
}

export function NoteCard({
  note,
  category,
  viewMode,
  backlinkCount = 0,
  onOpen,
  onTogglePin,
  onDelete,
  onTagClick,
}: NoteCardProps) {
  const excerpt = getPlainTextExcerpt(note.content, viewMode === 'list' ? 110 : 155);
  const catColor = category?.color ?? 'indigo';
  const catName = category?.name ?? 'Uncategorized';

  return (
    <article
      className={`note-card ${note.isPinned ? 'is-pinned' : ''} ${
        viewMode === 'list' ? 'list-mode' : ''
      }`}
    >
      <div className="note-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className={`category-badge cat-${catColor}`}>
            <span className={`cat-dot cat-dot-${catColor}`} aria-hidden="true" />
            {catName}
          </span>
          {note.type === 'moc' && (
            <span className="meta-badge meta-badge-moc">MOC</span>
          )}
          {note.status === 'archived' && (
            <span className="meta-badge meta-badge-archived">Archived</span>
          )}
        </div>

        <div className="note-card-actions">
          <button
            type="button"
            className={`icon-btn ${note.isPinned ? 'active' : ''}`}
            onClick={() => onTogglePin(note.id)}
            aria-label={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
            aria-pressed={note.isPinned}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onOpen(note)}
            aria-label={`Edit ${note.title}`}
            title="Open note"
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onDelete(note)}
            aria-label={`Delete ${note.title}`}
            title="Delete note"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div
        className="note-card-body"
        onClick={() => onOpen(note)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(note);
          }
        }}
      >
        <h2 className="note-card-title">{note.title}</h2>
        <p className="note-card-excerpt">
          {excerpt || 'No content yet — click to start writing.'}
        </p>
      </div>

      <div className="note-card-footer">
        <div className="note-tags-row">
          {note.tags.slice(0, 4).map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-chip"
              onClick={() => onTagClick(tag)}
              aria-label={`Filter by tag ${tag}`}
            >
              #{tag}
            </button>
          ))}
          {note.tags.length > 4 && (
            <span className="note-date">+{note.tags.length - 4}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {backlinkCount > 0 && (
            <span
              className="note-date"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
              title={`${backlinkCount} backlink${backlinkCount === 1 ? '' : 's'}`}
            >
              <Link2 size={12} aria-hidden="true" />
              {backlinkCount}
            </span>
          )}
          <time className="note-date" dateTime={note.updatedAt}>
            {formatRelativeTime(note.updatedAt)}
          </time>
        </div>
      </div>
    </article>
  );
}
