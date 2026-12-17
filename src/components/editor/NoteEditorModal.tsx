import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Eye,
  Link2,
  PenLine,
  Pin,
  Trash2,
  X,
} from 'lucide-react';
import type { Category, Note, NoteDraft, NoteStatus, NoteType } from '../../types/note';
import { formatFullDate } from '../../utils/formatDate';
import { extractWikiLinks, serializeNoteToMarkdown } from '../../utils/frontmatter';
import { MarkdownPreview } from './MarkdownPreview';
import { TagInput } from './TagInput';

interface NoteEditorModalProps {
  isOpen: boolean;
  note: Note | null;
  initialTitle?: string;
  categories: Category[];
  defaultCategoryId: string;
  existingTags: string[];
  noteTitleMap: Map<string, Note>;
  backlinks: Note[];
  onClose: () => void;
  onSave: (draft: NoteDraft, noteId?: string) => void;
  onOpenWikiLink: (targetTitle: string) => void;
  onRequestDelete?: (note: Note) => void;
  onExportMarkdown?: (note: Note) => void;
}

const STATUS_OPTIONS: { value: NoteStatus; label: string }[] = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'active', label: 'Active' },
  { value: 'evergreen', label: 'Evergreen' },
  { value: 'archived', label: 'Archived' },
];

const TYPE_OPTIONS: { value: NoteType; label: string }[] = [
  { value: 'note', label: 'Note' },
  { value: 'moc', label: 'MOC' },
  { value: 'project', label: 'Project' },
  { value: 'resource', label: 'Resource' },
  { value: 'reflection', label: 'Reflection' },
];

export function NoteEditorModal({
  isOpen,
  note,
  initialTitle,
  categories,
  defaultCategoryId,
  existingTags,
  noteTitleMap,
  backlinks,
  onClose,
  onSave,
  onOpenWikiLink,
  onRequestDelete,
  onExportMarkdown,
}: NoteEditorModalProps) {
  const [title, setTitle] = useState(note?.title ?? initialTitle ?? '');
  const [content, setContent] = useState(note?.content ?? '');
  const [categoryId, setCategoryId] = useState(note?.categoryId ?? defaultCategoryId);
  const [tags, setTags] = useState<string[]>(note?.tags ?? []);
  const [status, setStatus] = useState<NoteStatus>(note?.status ?? 'active');
  const [type, setType] = useState<NoteType>(note?.type ?? 'note');
  const [isPinned, setIsPinned] = useState(note?.isPinned ?? false);
  const [tab, setTab] = useState<'edit' | 'preview'>(note ? 'preview' : 'edit');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const outgoingLinks = useMemo(() => extractWikiLinks(content), [content]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(
      {
        title,
        content,
        categoryId,
        tags,
        status,
        type,
        isPinned,
      },
      note?.id,
    );
  };

  const handleExportMd = () => {
    const now = new Date().toISOString();
    const snapshot: Note = {
      id: note?.id ?? 'draft',
      title: title.trim() || 'Untitled Note',
      content,
      categoryId,
      tags,
      status,
      type,
      isPinned,
      createdAt: note?.createdAt ?? now,
      updatedAt: now,
    };

    if (onExportMarkdown) {
      onExportMarkdown(snapshot);
      return;
    }

    const markdown = serializeNoteToMarkdown(snapshot);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${snapshot.title.replace(/[\\/:*?"<>|]/g, '-')}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-editor-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-panel" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 id="note-editor-heading" className="modal-title">
              {note ? 'Note Workspace' : 'Create New Note'}
            </h2>
            <div className="mode-tabs" role="tablist" aria-label="Editor mode">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'edit'}
                className={`mode-tab ${tab === 'edit' ? 'active' : ''}`}
                onClick={() => setTab('edit')}
              >
                <PenLine size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
                Edit
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'preview'}
                className={`mode-tab ${tab === 'preview' ? 'active' : ''}`}
                onClick={() => setTab('preview')}
              >
                <Eye size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
                Preview
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="icon-btn"
              onClick={handleExportMd}
              aria-label="Export Markdown file"
              title="Export .md with YAML frontmatter"
            >
              <Download size={16} />
            </button>
            <button
              type="button"
              className={`icon-btn ${isPinned ? 'active' : ''}`}
              onClick={() => setIsPinned((prev) => !prev)}
              aria-label={isPinned ? 'Unpin note' : 'Pin note'}
              aria-pressed={isPinned}
              title={isPinned ? 'Pinned' : 'Pin note'}
            >
              <Pin size={16} />
            </button>
            {note && onRequestDelete && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => onRequestDelete(note)}
                aria-label="Delete note"
                title="Delete note"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close editor"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div>
            <label htmlFor="note-title-input" className="form-label" style={{ display: 'none' }}>
              Note title
            </label>
            <input
              id="note-title-input"
              type="text"
              className="editor-title-input"
              placeholder="Note title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus={!note}
            />
          </div>

          <div className="editor-meta-row">
            <div className="form-field" style={{ minWidth: 150, flex: '1 1 160px' }}>
              <label className="form-label" htmlFor="note-category-select">
                Category
              </label>
              <select
                id="note-category-select"
                className="select-input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ minWidth: 130, flex: '1 1 140px' }}>
              <label className="form-label" htmlFor="note-status-select">
                Status
              </label>
              <select
                id="note-status-select"
                className="select-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as NoteStatus)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ minWidth: 130, flex: '1 1 140px' }}>
              <label className="form-label" htmlFor="note-type-select">
                Type
              </label>
              <select
                id="note-type-select"
                className="select-input"
                value={type}
                onChange={(e) => setType(e.target.value as NoteType)}
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {note && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Created {formatFullDate(note.createdAt)} · Updated {formatFullDate(note.updatedAt)}
            </div>
          )}

          <TagInput tags={tags} existingTags={existingTags} onChange={setTags} />

          {tab === 'edit' ? (
            <div className="form-field">
              <label className="form-label" htmlFor="note-content-textarea">
                Content (Markdown &amp; [[Wiki Links]] supported)
              </label>
              <textarea
                id="note-content-textarea"
                className="textarea-input editor-textarea"
                placeholder="Write in Markdown and link notes using [[Note Title]]..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
          ) : (
            <MarkdownPreview
              content={content}
              noteTitleMap={noteTitleMap}
              onOpenWikiLink={onOpenWikiLink}
            />
          )}

          {(outgoingLinks.length > 0 || backlinks.length > 0) && (
            <section className="backlinks-panel" aria-label="Note connections">
              {outgoingLinks.length > 0 && (
                <div className="connections-group">
                  <div className="connections-heading">
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span>Outgoing links ({outgoingLinks.length})</span>
                  </div>
                  <div className="connections-list">
                    {outgoingLinks.map(({ targetTitle, displayText }) => {
                      const exists = noteTitleMap.has(targetTitle.toLowerCase());
                      return (
                        <button
                          key={targetTitle}
                          type="button"
                          className={`wiki-link ${exists ? 'resolved' : 'unresolved'}`}
                          onClick={() => onOpenWikiLink(targetTitle)}
                        >
                          {displayText}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {backlinks.length > 0 && (
                <div className="connections-group">
                  <div className="connections-heading">
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>Backlinks ({backlinks.length})</span>
                  </div>
                  <div className="connections-list">
                    {backlinks.map((source) => (
                      <button
                        key={source.id}
                        type="button"
                        className="backlink-chip"
                        onClick={() => onOpenWikiLink(source.title)}
                      >
                        <Link2 size={12} aria-hidden="true" />
                        <span>{source.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="modal-footer">
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Use [[Note Title]] to link notes together
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {note ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
