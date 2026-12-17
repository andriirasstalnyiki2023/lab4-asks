import type { FilterState, Note } from '../types/note';
import { extractWikiLinks } from './frontmatter';

export interface TagCount {
  tag: string;
  count: number;
}

export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function extractTagCounts(notes: Note[]): TagCount[] {
  const counts = new Map<string, number>();

  for (const note of notes) {
    for (const tag of note.tags) {
      const normalized = normalizeTag(tag);
      if (!normalized) continue;
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getPlainTextExcerpt(markdown: string, maxLength = 150): string {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[\[([^[\]|]+?)\|([^[\]]+?)\]\]/g, '$2')
    .replace(/\[\[([^[\]]+?)\]\]/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[>\-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength).trimEnd()}…`;
}

export function filterAndSortNotes(notes: Note[], filters: FilterState): Note[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = notes.filter((note) => {
    if (filters.scope === 'pinned' && !note.isPinned) {
      return false;
    }

    if (
      filters.scope === 'archived' &&
      note.status !== 'archived' &&
      note.categoryId !== 'cat-archives'
    ) {
      return false;
    }

    if (filters.categoryId && note.categoryId !== filters.categoryId) {
      return false;
    }

    if (filters.selectedTags.length > 0) {
      const noteTags = new Set(note.tags.map(normalizeTag));
      const hasAllTags = filters.selectedTags.every((t) => noteTags.has(normalizeTag(t)));
      if (!hasAllTags) {
        return false;
      }
    }

    if (query) {
      const inTitle = note.title.toLowerCase().includes(query);
      const inContent = note.content.toLowerCase().includes(query);
      const inTags = note.tags.some((t) => t.toLowerCase().includes(query));
      if (!inTitle && !inContent && !inTags) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy !== 'title-asc' && a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }

    switch (filters.sortBy) {
      case 'updatedAt-asc':
        return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
      case 'createdAt-desc':
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'updatedAt-desc':
      default:
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    }
  });
}

export function buildNoteTitleMap(notes: Note[]): Map<string, Note> {
  const map = new Map<string, Note>();
  for (const note of notes) {
    const key = note.title.trim().toLowerCase();
    if (key && !map.has(key)) {
      map.set(key, note);
    }
  }
  return map;
}

export function computeBacklinks(notes: Note[]): Map<string, Note[]> {
  const byTitle = buildNoteTitleMap(notes);
  const backlinks = new Map<string, Note[]>();

  for (const note of notes) {
    backlinks.set(note.id, []);
  }

  for (const sourceNote of notes) {
    const targets = extractWikiLinks(sourceNote.content);
    for (const { targetTitle } of targets) {
      const targetNote = byTitle.get(targetTitle.toLowerCase());
      if (!targetNote || targetNote.id === sourceNote.id) continue;

      const list = backlinks.get(targetNote.id);
      if (list && !list.some((item) => item.id === sourceNote.id)) {
        list.push(sourceNote);
      }
    }
  }

  return backlinks;
}
