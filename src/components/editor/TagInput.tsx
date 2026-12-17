import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { normalizeTag } from '../../utils/filterNotes';

interface TagInputProps {
  tags: string[];
  existingTags: string[];
  onChange: (nextTags: string[]) => void;
}

export function TagInput({ tags, existingTags, onChange }: TagInputProps) {
  const [inputValue, setInputValue] = useState('');

  const addTag = (raw: string) => {
    const normalized = normalizeTag(raw);
    if (!normalized || tags.includes(normalized)) {
      setInputValue('');
      return;
    }
    onChange([...tags, normalized]);
    setInputValue('');
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (inputValue.trim()) {
        addTag(inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  const suggestions = existingTags
    .filter((t) => !tags.includes(t) && (!inputValue || t.includes(normalizeTag(inputValue))))
    .slice(0, 6);

  return (
    <div className="form-field">
      <label className="form-label" htmlFor="note-tags-input">
        Tags
      </label>
      <div className="tag-input-wrapper">
        {tags.map((tag) => (
          <span key={tag} className="tag-removable">
            #{tag}
            <button
              type="button"
              className="tag-remove-btn"
              onClick={() => removeTag(tag)}
              aria-label={`Remove tag ${tag}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          id="note-tags-input"
          type="text"
          className="tag-inline-input"
          placeholder="Add tag and press Enter..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (inputValue.trim()) addTag(inputValue);
          }}
        />
      </div>

      {suggestions.length > 0 && (
        <div className="tag-suggestions" aria-label="Suggested tags">
          {suggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-chip"
              onClick={() => addTag(tag)}
            >
              + #{tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
