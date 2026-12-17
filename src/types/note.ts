export type CategoryColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';

export type NoteStatus = 'inbox' | 'active' | 'evergreen' | 'archived';

export type NoteType = 'note' | 'moc' | 'project' | 'resource' | 'reflection';

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  description?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  categoryId: string;
  tags: string[];
  status: NoteStatus;
  type: NoteType;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteDraft {
  title: string;
  content: string;
  categoryId: string;
  tags: string[];
  status: NoteStatus;
  type: NoteType;
  isPinned: boolean;
}

export type SortOption =
  | 'updatedAt-desc'
  | 'updatedAt-asc'
  | 'createdAt-desc'
  | 'title-asc';

export type ViewMode = 'grid' | 'list';

export type NavScope = 'all' | 'pinned' | 'archived';

export interface FilterState {
  searchQuery: string;
  scope: NavScope;
  categoryId: string | null;
  selectedTags: string[];
  sortBy: SortOption;
}

export interface BrainExportData {
  version: number;
  exportedAt: string;
  categories: Category[];
  notes: Note[];
}
