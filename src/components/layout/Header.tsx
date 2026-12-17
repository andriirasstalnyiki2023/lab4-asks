import type { RefObject } from 'react';
import { LayoutGrid, List, Menu, Plus, Search, X } from 'lucide-react';
import type { SortOption, ViewMode } from '../../types/note';

interface HeaderProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  sortBy: SortOption;
  viewMode: ViewMode;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortOption) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onOpenSidebar: () => void;
  onNewNote: () => void;
}

export function Header({
  searchInputRef,
  searchQuery,
  sortBy,
  viewMode,
  onSearchChange,
  onSortChange,
  onViewModeChange,
  onOpenSidebar,
  onNewNote,
}: HeaderProps) {
  return (
    <header className="top-header">
      <button
        type="button"
        className="icon-btn mobile-menu-btn"
        onClick={onOpenSidebar}
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      <div className="search-box">
        <Search size={16} className="search-icon" aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="search"
          className="search-input"
          placeholder="Search notes, tags, or content... (Press /)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search notes"
        />
        {searchQuery && (
          <button
            type="button"
            className="icon-btn search-clear-btn"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="header-controls">
        <select
          className="sort-select"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          aria-label="Sort notes"
        >
          <option value="updatedAt-desc">Recently updated</option>
          <option value="createdAt-desc">Newest created</option>
          <option value="updatedAt-asc">Oldest updated</option>
          <option value="title-asc">Title (A–Z)</option>
        </select>

        <div className="view-toggle" role="group" aria-label="Layout view">
          <button
            type="button"
            className={`icon-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => onViewModeChange('grid')}
            aria-label="Grid view"
            aria-pressed={viewMode === 'grid'}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            className={`icon-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => onViewModeChange('list')}
            aria-label="List view"
            aria-pressed={viewMode === 'list'}
          >
            <List size={16} />
          </button>
        </div>

        <button type="button" className="btn-primary" onClick={onNewNote}>
          <Plus size={16} />
          <span>New</span>
        </button>
      </div>
    </header>
  );
}
