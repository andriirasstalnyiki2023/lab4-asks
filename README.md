# Second Brain — Персональна база знань

Веб-застосунок та файлове сховище Markdown-нотаток для організації персональних знань за методологією **PARA + Inbox**, із підтримкою YAML frontmatter, внутрішніх двосторонніх посилань `[[Назва нотатки]]`, Backlinks, тегів, пошуку та Agent Skill.

---

## Основні можливості

- **CRUD для нотаток**: створення, перегляд (Markdown Preview), редагування та безпечне видалення з діалогом підтвердження.
- **Організація за PARA + Inbox**: категорії `Inbox`, `Projects`, `Areas`, `Resources`, `Archives` + можливість створювати й видаляти власні категорії з акцентними кольорами.
- **YAML Frontmatter та метадані**: підтримка полів `title`, `created`, `updated`, `tags`, `status` (`inbox`, `active`, `evergreen`, `archived`) та `type` (`note`, `moc`, `project`, `resource`, `reflection`).
- **Внутрішні посилання `[[Назва нотатки]]` та Backlinks**: інтерактивний перехід між зв'язаними нотатками у режимі перегляду та автоматичний підрахунок і панель зворотних посилань (**Outgoing links** і **Backlinks**).
- **Карта знань (MOC) та архів**: виділені бейджі `MOC` та `Archived`, окремі фільтри `Pinned` і `Archived` у бічній панелі.
- **Пошук, фільтрація та сортування**: миттєвий пошук по заголовках, тексту й тегах (клавіша `/`), мульти-фільтр за тегами, вибір категорії, сортування (`updatedAt`, `createdAt`, `title`) та перемикач режимів **Grid / List**.
- **Надійна робота в браузері**:
  - збереження у `localStorage` з автоматичною зворотно-сумісною міграцією старих записів (`v1` -> `v2`);
  - експорт окремих нотаток у `.md` з YAML frontmatter та імпорт `.md`-файлів;
  - повний JSON-експорт і відновлення резервної копії бази знань;
  - світла й темна теми оформлення (**Light / Dark Mode**) та адаптивний інтерфейс.

---

## Архітектура та стек технологій

- **Фронтенд**: React 19, TypeScript (`tsc -b`), Vite 8
- **Іконки**: `lucide-react`
- **Стилізація**: модульний CSS із дизайн-токенами (`src/styles/tokens.css`, `src/index.css`) для світлої та темної тем
- **Тестування та якість коду**: Vitest, React Testing Library (`@testing-library/react`, `@testing-library/user-event`), `jsdom`, Oxlint

Архітектура побудована за принципом розділення відповідальності:
- **Доменні типи** (`src/types/`) — контракти `Note`, `Category`, `FilterState`, `BrainExportData`.
- **Чисті утиліти** (`src/utils/`) — парсер/серіалізатор YAML frontmatter, екстрактор `[[wiki-links]]`, обчислення `Backlinks`, фільтрація/сортування та форматування дат.
- **Шар збереження** (`src/services/`) — адаптер `localStorage` із міграцією версій схеми та валідацією JSON-резервів.
- **Хуки стану** (`src/hooks/`) — `useNotesStore` (CRUD, імпорт `.md`, категорії) та `useTheme`.
- **UI-компоненти** (`src/components/`) — макет (`Sidebar`, `Header`), дашборд (`StatsBar`, `NoteGrid`, `NoteCard`, `EmptyState`), редактор (`NoteEditorModal`, `MarkdownPreview`, `TagInput`) та модальні вікна (`CategoryModal`, `ConfirmDialog`).

---

## Структура проєкту

```text
agy-lab4-second-brain/
├── .agents/
│   └── skills/
│       └── second-brain/
│           └── SKILL.md            # Інструкції Agent Skill для роботи з базою знань
├── notes/                          # Файлове сховище навчальних Markdown-нотаток
│   ├── Inbox/                      # Сирі нотатки для опрацювання
│   ├── Projects/                   # Активні навчальні та інженерні проєкти
│   ├── Areas/                      # Постійні сфери відповідальності та стандарти
│   ├── Resources/                  # Довідники та MOC-карта знань
│   └── Archives/                   # Завершені та архівовані матеріали
├── src/
│   ├── __tests__/                  # Інтеграційні тести застосунку (App.test.tsx)
│   ├── components/
│   │   ├── dashboard/              # StatsBar, NoteGrid, NoteCard, EmptyState
│   │   ├── editor/                 # NoteEditorModal, MarkdownPreview, TagInput
│   │   ├── layout/                 # Sidebar, Header
│   │   └── modals/                 # CategoryModal, ConfirmDialog
│   ├── constants/
│   │   └── seedData.ts             # Категорії за замовчуванням та початкові нотатки
│   ├── hooks/                      # useNotesStore.ts, useTheme.ts
│   ├── services/                   # noteStorage.ts + unit-тести міграції
│   ├── styles/                     # tokens.css (теми та колірні змінні)
│   ├── types/                      # note.ts
│   ├── utils/                      # filterNotes.ts, frontmatter.ts, formatDate.ts + тести
│   ├── App.tsx                     # Кореневий компонент
│   └── main.tsx                    # Точка входу
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Інструкція запуску

### Вимоги
- Node.js `>= 20` (перевірено на `v22.14.0`) та `npm`

### Команди

```bash
# 1. Встановити залежності
npm install

# 2. Запустити локальний сервер розробки (http://localhost:5173/)
npm run dev

# 3. Запустити модульні та інтеграційні тести
npm test

# 4. Перевірити код лінтером
npm run lint

# 5. Виконати перевірку типів TypeScript та зібрати production-бандл
npm run build
```

---

## Результати тестування

- **`npm test` (Vitest + React Testing Library)**: **4 тестові файли, 20 тестів пройдено (20 passed)**:
  - `src/utils/__tests__/frontmatter.test.ts` (3 тести): парсинг YAML frontmatter, серіалізація нотаток у `.md`, вилучення `[[wiki-links]]` з ігноруванням кодових блоків.
  - `src/utils/__tests__/filterNotes.test.ts` (8 тестів): нормалізація тегів, підрахунок тегів, очищення ексцерптів, фільтрація, сортування, обчислення Backlinks.
  - `src/services/__tests__/noteStorage.test.ts` (5 тестів): ініціалізація, збереження/завантаження, JSON backup, безпечна міграція старих `v1`-записів `localStorage`.
  - `src/__tests__/App.test.tsx` (4 тести): пошук, повний CRUD-цикл, фільтрація за категоріями та створення категорії, двосторонні wiki-посилання, Backlinks і перегляд `Archived`.
- **`npm run lint` (Oxlint)**: **0 попереджень, 0 помилок** (27 файлів).
- **`npm run build` (`tsc -b && vite build`)**: успішна компіляція TypeScript та production-збірка у `dist/`.
