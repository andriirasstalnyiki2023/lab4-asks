import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('Second Brain App', () => {
  it('renders dashboard with seeded notes and allows searching', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'All Notes' })).toBeInTheDocument();
    expect(
      screen.getByText('MOC — Карта знань з Computer Science та інженерії ПЗ'),
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search notes');
    await user.type(searchInput, 'Git');

    expect(screen.getByText('Гілки та стратегії злиття в Git')).toBeInTheDocument();
    expect(
      screen.queryByText('Асимптотична складність Big-O'),
    ).not.toBeInTheDocument();
  });

  it('creates, edits, and deletes a note', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Create a note
    await user.click(screen.getByRole('button', { name: 'New Note' }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText('Note title'), 'Vitest Integration Note');
    await user.type(
      within(dialog).getByLabelText(/^Content/i),
      '## Checklist\n- Verify CRUD flow',
    );
    const tagInput = within(dialog).getByLabelText('Tags');
    await user.type(tagInput, 'testing{enter}');
    await user.click(within(dialog).getByRole('button', { name: 'Create Note' }));

    expect(screen.getByText('Vitest Integration Note')).toBeInTheDocument();

    // Edit the created note
    await user.click(screen.getByRole('button', { name: 'Edit Vitest Integration Note' }));
    const editDialog = screen.getByRole('dialog');
    const titleInput = within(editDialog).getByLabelText('Note title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Integration Note');
    await user.click(within(editDialog).getByRole('button', { name: 'Save Changes' }));

    expect(screen.getByText('Updated Integration Note')).toBeInTheDocument();

    // Delete the edited note with confirmation
    await user.click(screen.getByRole('button', { name: 'Delete Updated Integration Note' }));
    const confirmDialog = screen.getByRole('alertdialog');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Updated Integration Note')).not.toBeInTheDocument();
  });

  it('filters notes by category and creates a custom category', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByLabelText('Workspace navigation');
    await user.click(within(nav).getByRole('button', { name: /^Archives/i }));

    expect(screen.getByRole('heading', { name: 'Archives' })).toBeInTheDocument();
    expect(
      screen.getByText('Конспект курсу Проєктування реляційних БД'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Гілки та стратегії злиття в Git'),
    ).not.toBeInTheDocument();

    // Create a custom category
    await user.click(within(nav).getByRole('button', { name: 'Add category' }));
    const catDialog = screen.getByRole('dialog');
    await user.type(within(catDialog).getByLabelText('Category Name'), 'Reading List');
    await user.click(within(catDialog).getByRole('button', { name: 'Create Category' }));

    expect(within(nav).getByRole('button', { name: /^Reading List/i })).toBeInTheDocument();
  });

  it('navigates bidirectional wiki-links and displays backlinks and archived view', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open MOC note in preview mode and follow a [[wiki-link]]
    await user.click(
      screen.getByText('MOC — Карта знань з Computer Science та інженерії ПЗ'),
    );

    const dialog = screen.getByRole('dialog');
    const wikiButtons = within(dialog).getAllByRole('button', {
      name: 'Основи алгоритмів і структур даних',
    });
    await user.click(wikiButtons[0]);

    // Now viewing "Основи алгоритмів і структур даних" and its Backlinks
    const targetDialog = screen.getByRole('dialog');
    expect(
      within(targetDialog).getByDisplayValue('Основи алгоритмів і структур даних'),
    ).toBeInTheDocument();
    const connections = within(targetDialog).getByLabelText('Note connections');
    expect(within(connections).getByText(/Backlinks \(/i)).toBeInTheDocument();

    const bigOLinkButtons = within(connections).getAllByRole('button', {
      name: 'Асимптотична складність Big-O',
    });
    expect(bigOLinkButtons.length).toBeGreaterThanOrEqual(2);

    // Follow bidirectional link to Big-O and verify backlink back to Algorithms
    await user.click(bigOLinkButtons[0]);
    const bigODialog = screen.getByRole('dialog');
    expect(
      within(bigODialog).getByDisplayValue('Асимптотична складність Big-O'),
    ).toBeInTheDocument();
    const bigOConnections = within(bigODialog).getByLabelText('Note connections');
    expect(
      within(bigOConnections).getAllByRole('button', {
        name: 'Основи алгоритмів і структур даних',
      }).length,
    ).toBeGreaterThanOrEqual(2);

    // Close modal and check Archived view in Sidebar
    await user.click(within(bigODialog).getByRole('button', { name: 'Close editor' }));
    const nav = screen.getByLabelText('Workspace navigation');
    await user.click(within(nav).getByRole('button', { name: /^Archived/i }));
    expect(screen.getByRole('heading', { name: 'Archived Notes' })).toBeInTheDocument();
    expect(
      screen.getByText('Конспект курсу Проєктування реляційних БД'),
    ).toBeInTheDocument();
  });
});
