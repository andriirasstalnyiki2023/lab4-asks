---
name: second-brain
description: >-
  Manage and extend the personal Second Brain knowledge base (`notes/` PARA structure
  with YAML frontmatter and `[[Note Title]]` wiki-links) alongside the React/TypeScript
  web application. Use when creating, organizing, linking, reviewing, or archiving notes.
---

# Second Brain Knowledge Base Skill

This skill defines the conventions and workflows for maintaining the personal Second Brain repository (`notes/` + React/TypeScript web application).

## 1. Repository & PARA Folder Structure

All Markdown knowledge files live under `notes/` using the PARA + Inbox methodology:

- `notes/Inbox/` — raw captures and fleeting notes waiting to be processed (`status: inbox`)
- `notes/Projects/` — active initiatives with concrete outcomes and deadlines (`type: project`, `status: active`)
- `notes/Areas/` — ongoing responsibilities, habits, and engineering standards (`status: active`)
- `notes/Resources/` — evergreen reference notes, study summaries, and Maps of Content (`type: resource` or `type: moc`, `status: evergreen` or `active`)
- `notes/Archives/` — completed or inactive notes preserved for reference (`status: archived`)

## 2. Mandatory YAML Frontmatter Schema

Every Markdown file in `notes/` MUST begin with YAML frontmatter containing these 6 fields:

```yaml
---
title: Назва нотатки
created: 2026-12-17T10:00:00.000Z
updated: 2026-12-17T10:00:00.000Z
tags: [tag-one, tag-two]
status: active
type: note
---
```

Allowed values:
- `status`: `inbox` | `active` | `evergreen` | `archived`
- `type`: `note` | `moc` | `project` | `resource` | `reflection`
- `tags`: lowercase kebab-case tags without leading `#`

## 3. Internal Links (`[[Wiki Links]]`) & MOCs

- Link related notes using `[[Exact Note Title]]` or `[[Exact Note Title|Display Text]]`.
- Whenever creating a new concept note, add at least one link to a parent **MOC** (`type: moc`) or a related note, and update related notes so key topics form bidirectional connections (Backlinks).
- Keep MOC notes updated whenever new notes join a topic cluster.

## 4. Workflows

### Creating a New Note
1. Choose the appropriate folder under `notes/` (`Inbox` for unprocessed ideas, `Projects`/`Areas`/`Resources` for structured notes).
2. Add full YAML frontmatter with ISO-8601 `created` and `updated` timestamps.
3. Add `[[Note Title]]` references to connect the note to existing notes or a MOC.
4. Keep `src/constants/seedData.ts` in sync if the note should ship in the web app's default seed data, or import the `.md` file in the UI via **Import Markdown (.md)**.

### Archiving a Note
1. Move the `.md` file to `notes/Archives/`.
2. Update `status: archived` and `updated` timestamp in YAML frontmatter.
3. Keep incoming `[[links]]` intact so historical references remain resolvable.

### Browser App Constraints
- The web app persists user edits in `localStorage` (with schema migration in `src/services/noteStorage.ts`).
- Because browser apps cannot write directly back to local disk without File System Access APIs, use **Export `.md`** on individual notes or **JSON** backup/restore in the sidebar to transfer notes safely.
