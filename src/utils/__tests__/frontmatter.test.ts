import { describe, expect, it } from 'vitest';
import type { Note } from '../../types/note';
import {
  extractWikiLinks,
  parseMarkdownWithFrontmatter,
  serializeNoteToMarkdown,
} from '../frontmatter';

describe('frontmatter utilities', () => {
  it('parses YAML frontmatter with inline tags and body', () => {
    const raw = `---
title: Основи алгоритмів
created: 2026-12-10T09:00:00.000Z
updated: 2026-12-17T10:00:00.000Z
tags: [algorithms, computer-science]
status: evergreen
type: resource
---

# Заголовок
Текст з [[Асимптотична складність Big-O]].`;

    const parsed = parseMarkdownWithFrontmatter(raw);
    expect(parsed.frontmatter).toEqual({
      title: 'Основи алгоритмів',
      created: '2026-12-10T09:00:00.000Z',
      updated: '2026-12-17T10:00:00.000Z',
      tags: ['algorithms', 'computer-science'],
      status: 'evergreen',
      type: 'resource',
    });
    expect(parsed.body).toContain('# Заголовок');
  });

  it('parses multiline YAML tag lists and round-trips serialized notes', () => {
    const sampleNote: Note = {
      id: 'n-1',
      title: 'MOC: Тестова карта',
      content: 'Посилання на [[Інша нотатка]].',
      categoryId: 'cat-resources',
      tags: ['moc', 'test'],
      status: 'evergreen',
      type: 'moc',
      isPinned: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    };

    const markdown = serializeNoteToMarkdown(sampleNote);
    const reparsed = parseMarkdownWithFrontmatter(markdown);

    expect(reparsed.frontmatter.title).toBe(sampleNote.title);
    expect(reparsed.frontmatter.tags).toEqual(sampleNote.tags);
    expect(reparsed.frontmatter.status).toBe('evergreen');
    expect(reparsed.frontmatter.type).toBe('moc');
    expect(reparsed.body).toBe(sampleNote.content);
  });

  it('extracts unique wiki links and ignores code blocks', () => {
    const md = `
Див. [[Основи алгоритмів]] та [[Основи алгоритмів|алгоритми]].
Також [[Big-O]] і \`[[Ignored Inline]]\`.

\`\`\`ts
const x = "[[Ignored Fenced]]";
\`\`\`
`;
    const links = extractWikiLinks(md);
    expect(links).toEqual([
      { targetTitle: 'Основи алгоритмів', displayText: 'Основи алгоритмів' },
      { targetTitle: 'Big-O', displayText: 'Big-O' },
    ]);
  });
});
