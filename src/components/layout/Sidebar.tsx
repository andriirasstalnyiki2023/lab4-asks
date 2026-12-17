import { useRef, type ChangeEvent } from 'react';
import {
  Archive,
  Brain,
  Download,
  FileUp,
  FolderPlus,
  Layers,
  Moon,
  Pin,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { Category, NavScope } from '../../types/note';
import type { TagCount } from '../../utils/filterNotes';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  totalNotes: number;
  pinnedCount: number;
  archivedCount: number;
  categories: Category[];
  categoryCounts: Record<string, number>;
  tagCounts: TagCount[];
  activeScope: NavScope;
  activeCategoryId: string | null;
  selectedTags: string[];
  theme: ThemeMode;
  onSelectAll: () => void;
  onSelectPinned: () => void;
  onSelectArchived: () => void;
  onSelectCategory: (categoryId: string) => void;
  onToggleTag: (tag: string) => void;
  onNewNote: () => void;
  onOpenNewCategory: () => void;
  onRequestDeleteCategory: (category: Category) => void;
  onToggleTheme: () => void;
  onExport: () => void;
  onImportFile: (rawJson: string) => void;
  onImportMarkdownFiles: (files: { fileName: string; content: string }[]) => void;
}

export function Sidebar({
  isOpen,
  onClose,
  totalNotes,
  pinnedCount,
  archivedCount,
  categories,
  categoryCounts,
  tagCounts,
  activeScope,
  activeCategoryId,
  selectedTags,
  theme,
  onSelectAll,
  onSelectPinned,
  onSelectArchived,
  onSelectCategory,
  onToggleTag,
  onNewNote,
  onOpenNewCategory,
  onRequestDeleteCategory,
  onToggleTheme,
  onExport,
  onImportFile,
  onImportMarkdownFiles,
}: SidebarProps) {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const mdInputRef = useRef<HTMLInputElement>(null);

  const handleJsonChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportFile(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleMarkdownChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = await Promise.all(
      Array.from(fileList).map(async (file) => ({
        fileName: file.name,
        content: await file.text(),
      })),
    );
    onImportMarkdownFiles(files);
    e.target.value = '';
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="brand">
          <div className="brand-mark">
            <div className="brand-icon" aria-hidden="true">
              <Brain size={19} />
            </div>
            <div>
              <div className="brand-name">Second Brain</div>
              <div className="brand-subtitle">Personal Knowledge Hub</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <button type="button" className="btn-primary" onClick={onNewNote}>
          <Plus size={17} />
          New Note
        </button>

        <nav className="sidebar-section" aria-label="Views">
          <div className="sidebar-section-header">
            <h2 className="sidebar-heading">Library</h2>
          </div>
          <button
            type="button"
            className={`nav-item ${activeScope === 'all' && !activeCategoryId ? 'active' : ''}`}
            onClick={() => {
              onSelectAll();
              onClose();
            }}
          >
            <span className="nav-item-left">
              <Layers size={16} aria-hidden="true" />
              <span className="nav-item-label">All Notes</span>
            </span>
            <span className="nav-count">{totalNotes}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeScope === 'pinned' && !activeCategoryId ? 'active' : ''}`}
            onClick={() => {
              onSelectPinned();
              onClose();
            }}
          >
            <span className="nav-item-left">
              <Pin size={16} aria-hidden="true" />
              <span className="nav-item-label">Pinned</span>
            </span>
            <span className="nav-count">{pinnedCount}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeScope === 'archived' && !activeCategoryId ? 'active' : ''}`}
            onClick={() => {
              onSelectArchived();
              onClose();
            }}
          >
            <span className="nav-item-left">
              <Archive size={16} aria-hidden="true" />
              <span className="nav-item-label">Archived</span>
            </span>
            <span className="nav-count">{archivedCount}</span>
          </button>
        </nav>

        <section className="sidebar-section" aria-label="Categories">
          <div className="sidebar-section-header">
            <h2 className="sidebar-heading">Categories</h2>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              onClick={onOpenNewCategory}
              aria-label="Add category"
              title="Add category"
            >
              <FolderPlus size={15} />
            </button>
          </div>

          {categories.map((cat) => {
            const isActive = activeCategoryId === cat.id;
            const count = categoryCounts[cat.id] ?? 0;
            return (
              <div key={cat.id} className="cat-row">
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onClose();
                  }}
                >
                  <span className="nav-item-left">
                    <span className={`cat-dot cat-dot-${cat.color}`} aria-hidden="true" />
                    <span className="nav-item-label">{cat.name}</span>
                  </span>
                  <span className="nav-count">{count}</span>
                </button>
                {categories.length > 1 && (
                  <button
                    type="button"
                    className="icon-btn cat-delete-btn"
                    onClick={() => onRequestDeleteCategory(cat)}
                    aria-label={`Delete category ${cat.name}`}
                    title={`Delete ${cat.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </section>

        <section className="sidebar-section" aria-label="Tags">
          <div className="sidebar-section-header">
            <h2 className="sidebar-heading">Tags</h2>
          </div>
          {tagCounts.length === 0 ? (
            <div style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              No tags yet
            </div>
          ) : (
            <div className="tag-cloud">
              {tagCounts.map(({ tag, count }) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`tag-filter-chip ${isSelected ? 'active' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => onToggleTag(tag)}
                  >
                    <span>#{tag}</span>
                    <span style={{ opacity: 0.75 }}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="sidebar-footer">
          <button type="button" className="nav-item" onClick={onToggleTheme}>
            <span className="nav-item-left">
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', fontSize: '0.8rem', padding: '7px 10px' }}
            onClick={() => mdInputRef.current?.click()}
          >
            <FileUp size={14} />
            Import Markdown (.md)
          </button>
          <input
            ref={mdInputRef}
            type="file"
            accept=".md,text/markdown"
            multiple
            onChange={handleMarkdownChange}
            style={{ display: 'none' }}
            aria-label="Import Markdown files"
          />

          <div className="footer-actions-row">
            <button type="button" className="btn-secondary" onClick={onExport}>
              <Download size={14} />
              JSON
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => jsonInputRef.current?.click()}
            >
              <Upload size={14} />
              Restore
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleJsonChange}
              style={{ display: 'none' }}
              aria-label="Import backup JSON file"
            />
          </div>
        </div>
      </aside>
    </>
  );
}
