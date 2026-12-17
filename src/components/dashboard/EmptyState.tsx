import { Plus, SearchX, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  hasAnyNotes: boolean;
  hasActiveFilters: boolean;
  onCreateNote: () => void;
  onClearFilters: () => void;
}

export function EmptyState({
  hasAnyNotes,
  hasActiveFilters,
  onCreateNote,
  onClearFilters,
}: EmptyStateProps) {
  if (hasAnyNotes && hasActiveFilters) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">
          <SearchX size={24} />
        </div>
        <h2>No matching notes found</h2>
        <p>Try adjusting your search query, category filter, or selected tags.</p>
        <button type="button" className="btn-secondary" onClick={onClearFilters}>
          Clear all filters
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        <Sparkles size={24} />
      </div>
      <h2>Your Second Brain is ready</h2>
      <p>Capture your first note, organize it with a category and tags, and build your personal knowledge hub.</p>
      <button type="button" className="btn-primary" onClick={onCreateNote}>
        <Plus size={16} />
        Create your first note
      </button>
    </div>
  );
}
