import type { ReactNode } from 'react';
import type { Note } from '../../types/note';

interface MarkdownPreviewProps {
  content: string;
  noteTitleMap?: Map<string, Note>;
  onOpenWikiLink?: (targetTitle: string) => void;
}

function isSafeUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

function renderInline(
  text: string,
  noteTitleMap?: Map<string, Note>,
  onOpenWikiLink?: (targetTitle: string) => void,
): ReactNode[] {
  const tokenRegex =
    /(\[\[[^[\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('[[') && token.endsWith(']]')) {
      const inner = token.slice(2, -2);
      const [rawTarget, rawDisplay] = inner.split('|');
      const targetTitle = rawTarget.trim();
      const displayText = (rawDisplay ?? rawTarget).trim();
      const exists = noteTitleMap?.has(targetTitle.toLowerCase()) ?? false;

      parts.push(
        <button
          key={key++}
          type="button"
          className={`wiki-link ${exists ? 'resolved' : 'unresolved'}`}
          onClick={() => onOpenWikiLink?.(targetTitle)}
          title={
            exists
              ? `Open "${targetTitle}"`
              : `Note "${targetTitle}" not found — click to create`
          }
        >
          {displayText}
        </button>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        parts.push(
          <a key={key++} href={linkMatch[2]} target="_blank" rel="noopener noreferrer">
            {linkMatch[1]}
          </a>,
        );
      } else {
        parts.push(token);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function MarkdownPreview({
  content,
  noteTitleMap,
  onOpenWikiLink,
}: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <div className="markdown-preview" style={{ color: 'var(--text-muted)' }}>
        Nothing to preview yet. Switch to Edit to write your note.
      </div>
    );
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={blockKey++}>
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={blockKey++}>
          {renderInline(line.slice(4), noteTitleMap, onOpenWikiLink)}
        </h3>,
      );
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push(
        <h2 key={blockKey++}>
          {renderInline(line.slice(3), noteTitleMap, onOpenWikiLink)}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h1 key={blockKey++}>
          {renderInline(line.slice(2), noteTitleMap, onOpenWikiLink)}
        </h1>,
      );
      i++;
      continue;
    }

    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      blocks.push(
        <blockquote key={blockKey++}>
          {renderInline(quoteLines.join(' '), noteTitleMap, onOpenWikiLink)}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={blockKey++}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, noteTitleMap, onOpenWikiLink)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={blockKey++}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, noteTitleMap, onOpenWikiLink)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|>\s+|[-*+]\s+|\d+\.\s+|```)/.test(lines[i])
    ) {
      paragraphLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={blockKey++}>
        {renderInline(paragraphLines.join(' '), noteTitleMap, onOpenWikiLink)}
      </p>,
    );
  }

  return <div className="markdown-preview">{blocks}</div>;
}
