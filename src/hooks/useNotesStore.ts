import { useCallback, useMemo, useState } from 'react';
import { DEFAULT_CATEGORIES, SEED_NOTES } from '../constants/seedData';
import {
  exportBrainData,
  loadInitialData,
  parseImportedBrainData,
  saveCategories,
  saveNotes,
} from '../services/noteStorage';
import type { Category, CategoryColor, Note, NoteDraft } from '../types/note';
import { extractTagCounts, normalizeTag } from '../utils/filterNotes';
import { parseMarkdownWithFrontmatter } from '../utils/frontmatter';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeTags(tags: string[]): string[] {
  const unique = new Set<string>();
  for (const tag of tags) {
    const normalized = normalizeTag(tag);
    if (normalized) unique.add(normalized);
  }
  return Array.from(unique);
}

export function useNotesStore() {
  const [initialState] = useState(() => loadInitialData());
  const [notes, setNotes] = useState<Note[]>(initialState.notes);
  const [categories, setCategories] = useState<Category[]>(initialState.categories);

  const tagCounts = useMemo(() => extractTagCounts(notes), [notes]);

  const createNote = useCallback((draft: NoteDraft): Note => {
    const timestamp = new Date().toISOString();
    const newNote: Note = {
      id: generateId('note'),
      title: draft.title.trim() || 'Untitled Note',
      content: draft.content,
      categoryId: draft.categoryId,
      tags: sanitizeTags(draft.tags),
      status: draft.status,
      type: draft.type,
      isPinned: draft.isPinned,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setNotes((prev) => {
      const next = [newNote, ...prev];
      saveNotes(next);
      return next;
    });

    return newNote;
  }, []);

  const updateNote = useCallback((id: string, draft: NoteDraft): Note | null => {
    let updated: Note | null = null;
    const timestamp = new Date().toISOString();

    setNotes((prev) => {
      const next = prev.map((note) => {
        if (note.id !== id) return note;
        updated = {
          ...note,
          title: draft.title.trim() || 'Untitled Note',
          content: draft.content,
          categoryId: draft.categoryId,
          tags: sanitizeTags(draft.tags),
          status: draft.status,
          type: draft.type,
          isPinned: draft.isPinned,
          updatedAt: timestamp,
        };
        return updated;
      });
      saveNotes(next);
      return next;
    });

    return updated;
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.filter((note) => note.id !== id);
      saveNotes(next);
      return next;
    });
  }, []);

  const togglePinNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.map((note) =>
        note.id === id
          ? { ...note, isPinned: !note.isPinned, updatedAt: new Date().toISOString() }
          : note,
      );
      saveNotes(next);
      return next;
    });
  }, []);

  const createCategory = useCallback(
    (name: string, color: CategoryColor, description?: string): Category => {
      const trimmed = name.trim();
      const newCategory: Category = {
        id: generateId('cat'),
        name: trimmed || 'Custom',
        color,
        description: description?.trim() || undefined,
      };

      setCategories((prev) => {
        const next = [...prev, newCategory];
        saveCategories(next);
        return next;
      });

      return newCategory;
    },
    [],
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setCategories((prevCats) => {
        if (prevCats.length <= 1) return prevCats;
        const nextCats = prevCats.filter((c) => c.id !== id);
        const fallbackId = nextCats[0].id;
        saveCategories(nextCats);

        setNotes((prevNotes) => {
          const nextNotes = prevNotes.map((note) =>
            note.categoryId === id ? { ...note, categoryId: fallbackId } : note,
          );
          saveNotes(nextNotes);
          return nextNotes;
        });

        return nextCats;
      });
    },
    [],
  );

  const getExportJson = useCallback(() => {
    return JSON.stringify(exportBrainData(notes, categories), null, 2);
  }, [notes, categories]);

  const importFromJson = useCallback((rawJson: string) => {
    const imported = parseImportedBrainData(rawJson);
    const validCategoryIds = new Set(imported.categories.map((c) => c.id));
    const fallbackCategoryId = imported.categories[0].id;

    const normalizedNotes = imported.notes.map((n) => ({
      ...n,
      categoryId: validCategoryIds.has(n.categoryId) ? n.categoryId : fallbackCategoryId,
      tags: sanitizeTags(n.tags),
    }));

    setCategories(imported.categories);
    setNotes(normalizedNotes);
    saveCategories(imported.categories);
    saveNotes(normalizedNotes);

    return {
      noteCount: normalizedNotes.length,
      categoryCount: imported.categories.length,
    };
  }, []);

  const importMarkdownNotes = useCallback(
    (files: { fileName: string; content: string }[], targetCategoryId?: string): number => {
      const fallbackCat = targetCategoryId ?? categories[0]?.id ?? 'cat-inbox';
      const now = new Date().toISOString();

      const parsedNotes: Note[] = files.map(({ fileName, content }) => {
        const { frontmatter, body } = parseMarkdownWithFrontmatter(content);
        const fallbackTitle = fileName.replace(/\.md$/i, '').trim() || 'Imported Note';
        const status = frontmatter.status ?? 'inbox';
        const categoryId =
          status === 'archived'
            ? (categories.find((c) => c.id === 'cat-archives')?.id ?? fallbackCat)
            : fallbackCat;

        return {
          id: generateId('note'),
          title: frontmatter.title || fallbackTitle,
          content: body,
          categoryId,
          tags: sanitizeTags(frontmatter.tags ?? []),
          status,
          type: frontmatter.type ?? 'note',
          isPinned: frontmatter.type === 'moc',
          createdAt: frontmatter.created ?? now,
          updatedAt: frontmatter.updated ?? now,
        };
      });

      setNotes((prev) => {
        const next = [...parsedNotes, ...prev];
        saveNotes(next);
        return next;
      });

      return parsedNotes.length;
    },
    [categories],
  );

  const resetDemoData = useCallback(() => {
    setCategories(DEFAULT_CATEGORIES);
    setNotes(SEED_NOTES);
    saveCategories(DEFAULT_CATEGORIES);
    saveNotes(SEED_NOTES);
  }, []);

  return {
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
    resetDemoData,
  };
}
