import type { Note, NoteStatus, NoteType } from '../types/note';

export interface NoteFrontmatter {
  title?: string;
  created?: string;
  updated?: string;
  tags?: string[];
  status?: NoteStatus;
  type?: NoteType;
}

export interface ParsedMarkdownNote {
  frontmatter: NoteFrontmatter;
  body: string;
}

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

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseInlineTags(value: string): string[] {
  const trimmed = value.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((item) => stripQuotes(item).trim())
      .filter(Boolean);
  }
  return trimmed
    .split(',')
    .map((item) => stripQuotes(item).trim())
    .filter(Boolean);
}

export function parseMarkdownWithFrontmatter(rawMarkdown: string): ParsedMarkdownNote {
  const normalized = rawMarkdown.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);

  if (!match) {
    return {
      frontmatter: {},
      body: normalized.trim(),
    };
  }

  const yamlBlock = match[1];
  const body = match[2].trim();
  const frontmatter: NoteFrontmatter = {};
  const lines = yamlBlock.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const kvMatch = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kvMatch) continue;

    const key = kvMatch[1].toLowerCase();
    const rawValue = kvMatch[2].trim();

    if (key === 'tags') {
      if (rawValue) {
        frontmatter.tags = parseInlineTags(rawValue);
      } else {
        const listTags: string[] = [];
        while (i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1])) {
          i++;
          const tagItem = stripQuotes(lines[i].replace(/^\s*-\s+/, ''));
          if (tagItem) listTags.push(tagItem);
        }
        frontmatter.tags = listTags;
      }
      continue;
    }

    const value = stripQuotes(rawValue);
    if (key === 'title' && value) {
      frontmatter.title = value;
    } else if (key === 'created' && value) {
      frontmatter.created = value;
    } else if (key === 'updated' && value) {
      frontmatter.updated = value;
    } else if (key === 'status' && VALID_STATUSES.has(value)) {
      frontmatter.status = value as NoteStatus;
    } else if (key === 'type' && VALID_TYPES.has(value)) {
      frontmatter.type = value as NoteType;
    }
  }

  return { frontmatter, body };
}

export function serializeNoteToMarkdown(note: Note): string {
  const safeTitle = note.title.includes(':') ? `"${note.title.replace(/"/g, '\\"')}"` : note.title;
  const tagsLine = `[${note.tags.join(', ')}]`;

  return [
    '---',
    `title: ${safeTitle}`,
    `created: ${note.createdAt}`,
    `updated: ${note.updatedAt}`,
    `tags: ${tagsLine}`,
    `status: ${note.status}`,
    `type: ${note.type}`,
    '---',
    '',
    note.content.trim(),
    '',
  ].join('\n');
}

export interface WikiLinkTarget {
  targetTitle: string;
  displayText: string;
}

export function extractWikiLinks(markdown: string): WikiLinkTarget[] {
  const withoutCodeBlocks = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]+`/g, '');

  const regex = /\[\[([^[\]|]+?)(?:\|([^[\]]+?))?\]\]/g;
  const seen = new Set<string>();
  const links: WikiLinkTarget[] = [];

  let match: RegExpExecArray | null;
  while ((match = regex.exec(withoutCodeBlocks)) !== null) {
    const targetTitle = match[1].trim();
    const displayText = (match[2] ?? match[1]).trim();
    const normalizedKey = targetTitle.toLowerCase();

    if (targetTitle && !seen.has(normalizedKey)) {
      seen.add(normalizedKey);
      links.push({ targetTitle, displayText });
    }
  }

  return links;
}
