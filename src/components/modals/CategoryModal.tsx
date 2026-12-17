import { useEffect, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import type { CategoryColor } from '../../types/note';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, color: CategoryColor, description?: string) => void;
}

const COLOR_OPTIONS: { value: CategoryColor; label: string }[] = [
  { value: 'indigo', label: 'Indigo' },
  { value: 'emerald', label: 'Emerald' },
  { value: 'sky', label: 'Sky' },
  { value: 'amber', label: 'Amber' },
  { value: 'rose', label: 'Rose' },
  { value: 'violet', label: 'Violet' },
];

export function CategoryModal({ isOpen, onClose, onCreate }: CategoryModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<CategoryColor>('violet');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate(name, color, description);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-panel small" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="category-modal-title" className="modal-title">
            New Category
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-field">
            <label className="form-label" htmlFor="category-name-input">
              Category Name
            </label>
            <input
              id="category-name-input"
              type="text"
              className="text-input"
              placeholder="e.g., Reading List, Architecture..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="category-desc-input">
              Description (optional)
            </label>
            <input
              id="category-desc-input"
              type="text"
              className="text-input"
              placeholder="Short summary of what belongs here"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Accent Color</span>
            <div className="color-picker-row">
              {COLOR_OPTIONS.map((opt) => {
                const selected = color === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`color-swatch-btn cat-dot-${opt.value} ${
                      selected ? 'selected' : ''
                    }`}
                    onClick={() => setColor(opt.value)}
                    aria-label={opt.label}
                    aria-pressed={selected}
                  >
                    {selected && <Check size={14} color="#ffffff" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <span />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={!name.trim()}>
              Create Category
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
