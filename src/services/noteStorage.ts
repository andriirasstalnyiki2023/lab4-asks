import { DEFAULT_CATEGORIES, SEED_NOTES } from '../constants/seedData';
import type {
  BrainExportData,
  Category,
  CategoryColor,
  Note,
  NoteStatus,
  NoteType,
} from '../types/note';

const STORAGE_KEYS = {
  NOTES: 'second_brain_notes_v1',
  CATEGORIES: 'second_brain_categories_v1',
  INITIALIZED: 'second_brain_initialized_v1',
  SCHEMA_VERSION: 'second_brain_schema_version',
} as const;

const CURRENT_SCHEMA_VERSION = '2';

const VALID_COLORS: ReadonlySet<string> = new Set<CategoryColor>([
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
]);

const VALID_STATUSES: ReadonlySet<string> = new Set<NoteStatus>([
  'inbox',
  'active',
  'evergreen',
  'archived',
]);

const VALID_TYPES: ReadonlySet<string> = new Set<NoteType>([
  'note',
  'moc',
  'project',
  'resource',
  'reflection',
]);

function isValidCategory(item: unknown): item is Category {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.color === 'string' &&
    VALID_COLORS.has(candidate.color)
  );
}

function inferStatusFromCategory(categoryId: string): NoteStatus {
  if (categoryId === 'cat-archives') return 'archived';
  if (categoryId === 'cat-inbox') return 'inbox';
  return 'active';
}

function inferTypeFromCategory(categoryId: string): NoteType {
  if (categoryId === 'cat-projects') return 'project';
  if (categoryId === 'cat-resources') return 'resource';
  if (categoryId === 'cat-journal') return 'reflection';
  return 'note';
}

export function migrateNoteRecord(
  item: unknown,
  validCategoryIds?: ReadonlySet<string>,
  fallbackCategoryId?: string,
): Note | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as Record<string, unknown>;

  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.title !== 'string' ||
    typeof candidate.content !== 'string' ||
    typeof candidate.categoryId !== 'string' ||
    !Array.isArray(candidate.tags) ||
    !candidate.tags.every((t) => typeof t === 'string') ||
    typeof candidate.isPinned !== 'boolean' ||
    typeof candidate.createdAt !== 'string' ||
    typeof candidate.updatedAt !== 'string'
  ) {
    return null;
  }

  const categoryId =
    validCategoryIds && !validCategoryIds.has(candidate.categoryId) && fallbackCategoryId
      ? fallbackCategoryId
      : candidate.categoryId;

  const status: NoteStatus =
    typeof candidate.status === 'string' && VALID_STATUSES.has(candidate.status)
      ? (candidate.status as NoteStatus)
      : inferStatusFromCategory(categoryId);

  const type: NoteType =
    typeof candidate.type === 'string' && VALID_TYPES.has(candidate.type)
      ? (candidate.type as NoteType)
      : inferTypeFromCategory(categoryId);

  return {
    id: candidate.id,
    title: candidate.title,
    content: candidate.content,
    categoryId,
    tags: candidate.tags,
    status,
    type,
    isPinned: candidate.isPinned,
    createdAt: candidate.createdAt,
    updatedAt: candidate.updatedAt,
  };
}

export function loadInitialData(): { notes: Note[]; categories: Category[] } {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

    if (!initialized) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(SEED_NOTES));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
      return {
        notes: SEED_NOTES,
        categories: DEFAULT_CATEGORIES,
      };
    }

    const rawCategories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    const rawNotes = localStorage.getItem(STORAGE_KEYS.NOTES);

    const parsedCategories: unknown = rawCategories ? JSON.parse(rawCategories) : null;
    const parsedNotes: unknown = rawNotes ? JSON.parse(rawNotes) : null;

    const loadedCategories = Array.isArray(parsedCategories)
      ? parsedCategories.filter(isValidCategory)
      : [];

    const categories =
      loadedCategories.length > 0 ? loadedCategories : DEFAULT_CATEGORIES;
    const validCategoryIds = new Set(categories.map((c) => c.id));
    const fallbackCategoryId = categories[0].id;

    const notes = Array.isArray(parsedNotes)
      ? parsedNotes
          .map((item) => migrateNoteRecord(item, validCategoryIds, fallbackCategoryId))
          .filter((note): note is Note => note !== null)
      : [];

    if (localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION) !== CURRENT_SCHEMA_VERSION) {
      localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
      localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
    }

    return {
      notes,
      categories,
    };
  } catch {
    return {
      notes: SEED_NOTES,
      categories: DEFAULT_CATEGORIES,
    };
  }
}

export function saveNotes(notes: Note[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveCategories(categories: Category[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportBrainData(notes: Note[], categories: Category[]): BrainExportData {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    categories,
    notes,
  };
}

export function parseImportedBrainData(rawJson: string): BrainExportData {
  const parsed: unknown = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.notes) || !Array.isArray(record.categories)) {
    throw new Error('Backup file must contain "notes" and "categories" arrays.');
  }

  const categories = record.categories.filter(isValidCategory);
  if (categories.length === 0) {
    throw new Error('Backup file contains no valid categories.');
  }

  const validCategoryIds = new Set(categories.map((c) => c.id));
  const fallbackCategoryId = categories[0].id;

  const notes = record.notes
    .map((item) => migrateNoteRecord(item, validCategoryIds, fallbackCategoryId))
    .filter((note): note is Note => note !== null);

  return {
    version: typeof record.version === 'number' ? record.version : 2,
    exportedAt: typeof record.exportedAt === 'string' ? record.exportedAt : new Date().toISOString(),
    categories,
    notes,
  };
}
