import type { Category, Note, ViewMode } from '../../types/note';
import { EmptyState } from './EmptyState';
import { NoteCard } from './NoteCard';

interface NoteGridProps {
  notes: Note[];
  totalNotes: number;
  categoriesById: Map<string, Category>;
  backlinksMap: Map<string, Note[]>;
  viewMode: ViewMode;
  hasActiveFilters: boolean;
  onOpenNote: (note: Note) => void;
  onTogglePin: (noteId: string) => void;
  onDeleteNote: (note: Note) => void;
  onTagClick: (tag: string) => void;
  onCreateNote: () => void;
  onClearFilters: () => void;
}

export function NoteGrid({
  notes,
  totalNotes,
  categoriesById,
  backlinksMap,
  viewMode,
  hasActiveFilters,
  onOpenNote,
  onTogglePin,
  onDeleteNote,
  onTagClick,
  onCreateNote,
  onClearFilters,
}: NoteGridProps) {
  if (notes.length === 0) {
    return (
      <EmptyState
        hasAnyNotes={totalNotes > 0}
        hasActiveFilters={hasActiveFilters}
        onCreateNote={onCreateNote}
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className={viewMode === 'grid' ? 'notes-grid' : 'notes-list'}>
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          category={categoriesById.get(note.categoryId)}
          viewMode={viewMode}
          backlinkCount={backlinksMap.get(note.id)?.length ?? 0}
          onOpen={onOpenNote}
          onTogglePin={onTogglePin}
          onDelete={onDeleteNote}
          onTagClick={onTagClick}
        />
      ))}
    </div>
  );
}
