import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, SEED_NOTES } from '../../constants/seedData';
import {
  exportBrainData,
  loadInitialData,
  parseImportedBrainData,
  saveCategories,
  saveNotes,
} from '../noteStorage';

describe('noteStorage service', () => {
  it('seeds default categories and notes on first initialization', () => {
    const data = loadInitialData();
    expect(data.categories).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(data.notes).toHaveLength(SEED_NOTES.length);
  });

  it('persists and reloads custom notes and categories', () => {
    const customCategories = [DEFAULT_CATEGORIES[0]];
    const customNotes = [
      {
        ...SEED_NOTES[0],
        id: 'custom-1',
        categoryId: customCategories[0].id,
        title: 'Custom Stored Note',
      },
    ];

    saveCategories(customCategories);
    saveNotes(customNotes);

    const reloaded = loadInitialData();
    expect(reloaded.categories).toEqual(customCategories);
    expect(reloaded.notes).toEqual(customNotes);
  });

  it('safely migrates legacy v1 notes missing status and type', () => {
    localStorage.setItem('second_brain_initialized_v1', 'true');
    localStorage.setItem('second_brain_categories_v1', JSON.stringify(DEFAULT_CATEGORIES));
    localStorage.setItem(
      'second_brain_notes_v1',
      JSON.stringify([
        {
          id: 'legacy-1',
          title: 'Old Note',
          content: 'Legacy body',
          categoryId: 'cat-archives',
          tags: ['legacy'],
          isPinned: false,
          createdAt: '2026-11-01T10:00:00.000Z',
          updatedAt: '2026-11-02T10:00:00.000Z',
        },
      ]),
    );

    const migrated = loadInitialData();
    expect(migrated.notes).toHaveLength(1);
    expect(migrated.notes[0].status).toBe('archived');
    expect(migrated.notes[0].type).toBe('note');
  });

  it('exports and validates imported JSON backups', () => {
    const exported = exportBrainData(SEED_NOTES, DEFAULT_CATEGORIES);
    const parsed = parseImportedBrainData(JSON.stringify(exported));

    expect(parsed.notes).toHaveLength(SEED_NOTES.length);
    expect(parsed.categories).toHaveLength(DEFAULT_CATEGORIES.length);
  });

  it('throws a descriptive error on invalid backup JSON', () => {
    expect(() => parseImportedBrainData('{"notes": [], "categories": []}')).toThrow(
      /no valid categories/i,
    );
    expect(() => parseImportedBrainData('{"bad": true}')).toThrow(
      /must contain "notes" and "categories"/i,
    );
  });
});
