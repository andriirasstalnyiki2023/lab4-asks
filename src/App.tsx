import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { NoteGrid } from './components/dashboard/NoteGrid';
import { StatsBar } from './components/dashboard/StatsBar';
import { NoteEditorModal } from './components/editor/NoteEditorModal';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { CategoryModal } from './components/modals/CategoryModal';
import { ConfirmDialog } from './components/modals/ConfirmDialog';
import { useNotesStore } from './hooks/useNotesStore';
import { useTheme } from './hooks/useTheme';
import type { Category, FilterState, Note, NoteDraft, ViewMode } from './types/note';
import {
  buildNoteTitleMap,
  computeBacklinks,
  filterAndSortNotes,
} from './utils/filterNotes';
import { serializeNoteToMarkdown } from './utils/frontmatter';

const INITIAL_FILTERS: FilterState = {
  searchQuery: '',
  scope: 'all',
  categoryId: null,
  selectedTags: [],
  sortBy: 'updatedAt-desc',
};

type PendingDelete =
  | { type: 'note'; note: Note }
  | { type: 'category'; category: Category }
  | null;

interface EditorState {
  open: boolean;
  note: Note | null;
  initialTitle?: string;
}

export function App() {
  const {
    notes,
    categories,
    tagCounts,
    createNote,
    updateNote,
    deleteNote,
    togglePinNote,
    createCategory,
    deleteCategory,
    getExportJson,
    importFromJson,
    importMarkdownNotes,
  } = useNotesStore();

  const { theme, toggleTheme } = useTheme();
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [editorState, setEditorState] = useState<EditorState>({
    open: false,
    note: null,
  });
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !isInputFocused) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const categoriesById = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const note of notes) {
      counts[note.categoryId] = (counts[note.categoryId] ?? 0) + 1;
    }
    return counts;
  }, [notes]);

  const pinnedCount = useMemo(
    () => notes.filter((n) => n.isPinned).length,
    [notes],
  );

  const archivedCount = useMemo(
    () => notes.filter((n) => n.status === 'archived' || n.categoryId === 'cat-archives').length,
    [notes],
  );

  const noteTitleMap = useMemo(() => buildNoteTitleMap(notes), [notes]);
  const backlinksMap = useMemo(() => computeBacklinks(notes), [notes]);

  const filteredNotes = useMemo(
    () => filterAndSortNotes(notes, filters),
    [notes, filters],
  );

  const existingTags = useMemo(() => tagCounts.map((t) => t.tag), [tagCounts]);

  const hasActiveFilters =
    Boolean(filters.searchQuery.trim()) ||
    filters.scope !== 'all' ||
    filters.categoryId !== null ||
    filters.selectedTags.length > 0;

  const activeCategory = filters.categoryId ? categoriesById.get(filters.categoryId) : null;

  const dashboardHeading = activeCategory
    ? activeCategory.name
    : filters.scope === 'pinned'
      ? 'Pinned Notes'
      : filters.scope === 'archived'
        ? 'Archived Notes'
        : 'All Notes';

  const dashboardSubtitle = activeCategory?.description
    ? activeCategory.description
    : `Showing ${filteredNotes.length} of ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;

  const handleToggleTag = (tag: string) => {
    setFilters((prev) => {
      const exists = prev.selectedTags.includes(tag);
      return {
        ...prev,
        selectedTags: exists
          ? prev.selectedTags.filter((t) => t !== tag)
          : [...prev.selectedTags, tag],
      };
    });
  };

  const handleClearFilters = () => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      sortBy: prev.sortBy,
    }));
  };

  const handleOpenNewNote = () => {
    setEditorState({ open: true, note: null });
    setSidebarOpen(false);
  };

  const handleOpenExistingNote = (note: Note) => {
    setEditorState({ open: true, note });
  };

  const handleOpenWikiLink = (targetTitle: string) => {
    const matched = noteTitleMap.get(targetTitle.trim().toLowerCase());
    if (matched) {
      setEditorState({ open: true, note: matched });
    } else {
      setEditorState({ open: true, note: null, initialTitle: targetTitle });
      showToast(`Creating new note "${targetTitle}"`);
    }
  };

  const handleSaveNote = (draft: NoteDraft, noteId?: string) => {
    if (noteId) {
      updateNote(noteId, draft);
      showToast('Note updated');
    } else {
      createNote(draft);
      showToast('Note created');
    }
    setEditorState({ open: false, note: null });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;

    if (pendingDelete.type === 'note') {
      deleteNote(pendingDelete.note.id);
      if (editorState.note?.id === pendingDelete.note.id) {
        setEditorState({ open: false, note: null });
      }
      showToast('Note deleted');
    } else {
      if (filters.categoryId === pendingDelete.category.id) {
        setFilters((prev) => ({ ...prev, categoryId: null }));
      }
      deleteCategory(pendingDelete.category.id);
      showToast(`Category "${pendingDelete.category.name}" deleted`);
    }
    setPendingDelete(null);
  };

  const handleExport = () => {
    const json = getExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `second-brain-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON');
  };

  const handleExportMarkdown = (note: Note) => {
    const markdown = serializeNoteToMarkdown(note);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${note.title.replace(/[\\/:*?"<>|]/g, '-')}.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported "${note.title}.md"`);
  };

  const handleImportFile = (rawJson: string) => {
    try {
      const result = importFromJson(rawJson);
      handleClearFilters();
      showToast(`Imported ${result.noteCount} notes and ${result.categoryCount} categories`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to import backup.';
      showToast(message);
    }
  };

  const handleImportMarkdownFiles = (files: { fileName: string; content: string }[]) => {
    const count = importMarkdownNotes(files, filters.categoryId ?? undefined);
    showToast(`Imported ${count} Markdown ${count === 1 ? 'note' : 'notes'}`);
  };

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        totalNotes={notes.length}
        pinnedCount={pinnedCount}
        archivedCount={archivedCount}
        categories={categories}
        categoryCounts={categoryCounts}
        tagCounts={tagCounts}
        activeScope={filters.scope}
        activeCategoryId={filters.categoryId}
        selectedTags={filters.selectedTags}
        theme={theme}
        onSelectAll={() => setFilters((prev) => ({ ...prev, scope: 'all', categoryId: null }))}
        onSelectPinned={() =>
          setFilters((prev) => ({ ...prev, scope: 'pinned', categoryId: null }))
        }
        onSelectArchived={() =>
          setFilters((prev) => ({ ...prev, scope: 'archived', categoryId: null }))
        }
        onSelectCategory={(categoryId) =>
          setFilters((prev) => ({ ...prev, scope: 'all', categoryId }))
        }
        onToggleTag={handleToggleTag}
        onNewNote={handleOpenNewNote}
        onOpenNewCategory={() => setCategoryModalOpen(true)}
        onRequestDeleteCategory={(category) => setPendingDelete({ type: 'category', category })}
        onToggleTheme={toggleTheme}
        onExport={handleExport}
        onImportFile={handleImportFile}
        onImportMarkdownFiles={handleImportMarkdownFiles}
      />

      <div className="main-area">
        <Header
          searchInputRef={searchInputRef}
          searchQuery={filters.searchQuery}
          sortBy={filters.sortBy}
          viewMode={viewMode}
          onSearchChange={(searchQuery) => setFilters((prev) => ({ ...prev, searchQuery }))}
          onSortChange={(sortBy) => setFilters((prev) => ({ ...prev, sortBy }))}
          onViewModeChange={setViewMode}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewNote={handleOpenNewNote}
        />

        <main className="dashboard-content">
          <div className="dashboard-title-row">
            <div>
              <h1 className="dashboard-title">{dashboardHeading}</h1>
              <p className="dashboard-subtitle">{dashboardSubtitle}</p>
            </div>
          </div>

          <StatsBar
            totalNotes={notes.length}
            pinnedNotes={pinnedCount}
            categoryCount={categories.length}
            tagCount={tagCounts.length}
          />

          {hasActiveFilters && (
            <div className="active-filters-bar" aria-label="Active filters">
              {filters.scope === 'pinned' && (
                <button
                  type="button"
                  className="active-filter-pill"
                  onClick={() => setFilters((prev) => ({ ...prev, scope: 'all' }))}
                >
                  Pinned only <X size={12} />
                </button>
              )}
              {filters.scope === 'archived' && (
                <button
                  type="button"
                  className="active-filter-pill"
                  onClick={() => setFilters((prev) => ({ ...prev, scope: 'all' }))}
                >
                  Archived only <X size={12} />
                </button>
              )}
              {activeCategory && (
                <button
                  type="button"
                  className="active-filter-pill"
                  onClick={() => setFilters((prev) => ({ ...prev, categoryId: null }))}
                >
                  Category: {activeCategory.name} <X size={12} />
                </button>
              )}
              {filters.selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="active-filter-pill"
                  onClick={() => handleToggleTag(tag)}
                >
                  #{tag} <X size={12} />
                </button>
              ))}
              {filters.searchQuery.trim() && (
                <button
                  type="button"
                  className="active-filter-pill"
                  onClick={() => setFilters((prev) => ({ ...prev, searchQuery: '' }))}
                >
                  Search: &ldquo;{filters.searchQuery.trim()}&rdquo; <X size={12} />
                </button>
              )}
              <button type="button" className="clear-filters-btn" onClick={handleClearFilters}>
                Clear all
              </button>
            </div>
          )}

          <NoteGrid
            notes={filteredNotes}
            totalNotes={notes.length}
            categoriesById={categoriesById}
            backlinksMap={backlinksMap}
            viewMode={viewMode}
            hasActiveFilters={hasActiveFilters}
            onOpenNote={handleOpenExistingNote}
            onTogglePin={togglePinNote}
            onDeleteNote={(note) => setPendingDelete({ type: 'note', note })}
            onTagClick={handleToggleTag}
            onCreateNote={handleOpenNewNote}
            onClearFilters={handleClearFilters}
          />
        </main>
      </div>

      {editorState.open && (
        <NoteEditorModal
          key={editorState.note?.id ?? `new-note-${editorState.initialTitle ?? ''}`}
          isOpen={editorState.open}
          note={editorState.note}
          initialTitle={editorState.initialTitle}
          categories={categories}
          defaultCategoryId={filters.categoryId ?? categories[0]?.id ?? 'cat-inbox'}
          existingTags={existingTags}
          noteTitleMap={noteTitleMap}
          backlinks={editorState.note ? (backlinksMap.get(editorState.note.id) ?? []) : []}
          onClose={() => setEditorState({ open: false, note: null })}
          onSave={handleSaveNote}
          onOpenWikiLink={handleOpenWikiLink}
          onRequestDelete={(note) => setPendingDelete({ type: 'note', note })}
          onExportMarkdown={handleExportMarkdown}
        />
      )}

      {categoryModalOpen && (
        <CategoryModal
          isOpen={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
          onCreate={(name, color, description) => {
            const created = createCategory(name, color, description);
            showToast(`Category "${created.name}" added`);
          }}
        />
      )}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title={pendingDelete?.type === 'category' ? 'Delete Category' : 'Delete Note'}
        message={
          pendingDelete?.type === 'category'
            ? `Delete "${pendingDelete.category.name}"? Notes in this category will be moved to another category.`
            : `Are you sure you want to permanently delete "${pendingDelete?.note.title}"?`
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
