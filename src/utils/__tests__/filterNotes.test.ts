import { describe, expect, it } from 'vitest';
import type { FilterState, Note } from '../../types/note';
import {
  computeBacklinks,
  extractTagCounts,
  filterAndSortNotes,
  getPlainTextExcerpt,
  normalizeTag,
} from '../filterNotes';

const sampleNotes: Note[] = [
  {
    id: '1',
    title: 'TypeScript Architecture',
    content: '# Patterns\nKeep **state** pure.',
    categoryId: 'cat-resources',
    tags: ['typescript', 'architecture'],
    status: 'evergreen',
    type: 'resource',
    isPinned: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: '2',
    title: 'Pinned Roadmap',
    content: 'Launch personal second brain MVP.',
    categoryId: 'cat-projects',
    tags: ['roadmap', 'typescript'],
    status: 'active',
    type: 'project',
    isPinned: true,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: '3',
    title: 'Alpha Habits',
    content: 'Morning reading ritual.',
    categoryId: 'cat-areas',
    tags: ['habits'],
    status: 'active',
    type: 'note',
    isPinned: false,
    createdAt: '2026-12-04T10:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
  },
];

const baseFilters: FilterState = {
  searchQuery: '',
  scope: 'all',
  categoryId: null,
  selectedTags: [],
  sortBy: 'updatedAt-desc',
};

describe('filterNotes utilities', () => {
  it('normalizes tags consistently', () => {
    expect(normalizeTag('  #Design System  ')).toBe('design-system');
    expect(normalizeTag('React')).toBe('react');
  });

  it('extracts sorted tag counts across notes', () => {
    const counts = extractTagCounts(sampleNotes);
    expect(counts[0]).toEqual({ tag: 'typescript', count: 2 });
    expect(counts).toHaveLength(4);
  });

  it('strips markdown formatting for plain text excerpts', () => {
    expect(getPlainTextExcerpt('# Heading\n> Quote **bold** `code`')).toBe(
      'Heading Quote bold code',
    );
  });

  it('floats pinned notes first in default updatedAt-desc sort', () => {
    const result = filterAndSortNotes(sampleNotes, baseFilters);
    expect(result.map((n) => n.id)).toEqual(['2', '3', '1']);
  });

  it('filters by search query across title, content, and tags', () => {
    const byTag = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      searchQuery: 'architecture',
    });
    expect(byTag.map((n) => n.id)).toEqual(['1']);

    const byContent = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      searchQuery: 'reading ritual',
    });
    expect(byContent.map((n) => n.id)).toEqual(['3']);
  });

  it('filters by category, pinned scope, and multiple tags', () => {
    const pinnedOnly = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      scope: 'pinned',
    });
    expect(pinnedOnly.map((n) => n.id)).toEqual(['2']);

    const byCategory = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      categoryId: 'cat-resources',
    });
    expect(byCategory.map((n) => n.id)).toEqual(['1']);

    const byMultipleTags = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      selectedTags: ['typescript', 'roadmap'],
    });
    expect(byMultipleTags.map((n) => n.id)).toEqual(['2']);
  });

  it('sorts alphabetically by title when title-asc is chosen', () => {
    const sorted = filterAndSortNotes(sampleNotes, {
      ...baseFilters,
      sortBy: 'title-asc',
    });
    expect(sorted.map((n) => n.id)).toEqual(['3', '2', '1']);
  });

  it('computes backlinks across mutually linked notes and strips wiki syntax in excerpts', () => {
    const linked: Note[] = [
      {
        ...sampleNotes[0],
        id: 'a',
        title: 'Note A',
        content: 'Links to [[Note B]] and [[Note B|alias]].',
      },
      {
        ...sampleNotes[1],
        id: 'b',
        title: 'Note B',
        content: 'Back to [[Note A]].',
      },
    ];

    const backlinks = computeBacklinks(linked);
    expect(backlinks.get('a')?.map((n) => n.id)).toEqual(['b']);
    expect(backlinks.get('b')?.map((n) => n.id)).toEqual(['a']);
    expect(getPlainTextExcerpt('Read [[Note B|this note]] now')).toBe(
      'Read this note now',
    );
  });
});
