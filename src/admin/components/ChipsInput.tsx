import { Plus, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

export interface ChipsInputProps {
  id?: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  maxItems?: number;
  suggestions?: string[];
}

export function ChipsInput({
  id,
  value,
  onChange,
  placeholder = 'Type an item and press Enter...',
  maxItems = 12,
  suggestions = [],
}: ChipsInputProps) {
  const [draft, setDraft] = useState('');

  const addValue = (raw: string) => {
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    if (value.length >= maxItems) return;
    if (value.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...value, cleaned]);
    setDraft('');
  };

  const removeAt = (index: number) => {
    onChange(value.filter((_, idx) => idx !== index));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addValue(draft);
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      removeAt(value.length - 1);
    }
  };

  const remainingSuggestions = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        {value.map((chip, idx) => (
          <span
            key={`${chip}-${idx}`}
            className="inline-flex items-center gap-1 rounded-xs border border-primary/20 bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary"
          >
            <span>{chip}</span>
            <button
              type="button"
              onClick={() => removeAt(idx)}
              aria-label={`Remove ${chip}`}
              className="rounded-xs p-0.5 text-primary/70 transition-colors hover:text-primary"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}

        {value.length < maxItems ? (
          <div className="flex min-w-[140px] flex-1 items-center gap-1">
            <input
              id={id}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={value.length === 0 ? placeholder : 'Add another...'}
              className="w-full bg-transparent px-1 py-0.5 text-sm text-ink placeholder:text-muted/65 focus:outline-none"
            />
            {draft.trim() ? (
              <button
                type="button"
                onClick={() => addValue(draft)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xs border border-border bg-bg px-2 py-0.5 text-[11px] font-medium text-ink hover:border-primary/40"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add</span>
              </button>
            ) : null}
          </div>
        ) : (
          <span className="px-1 text-[11px] text-muted">Limit of {maxItems} reached</span>
        )}
      </div>

      {remainingSuggestions.length > 0 && value.length < maxItems ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted">Suggestions:</span>
          {remainingSuggestions.slice(0, 6).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addValue(item)}
              className="rounded-xs border border-border bg-bg px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/35 hover:text-primary"
            >
              + {item}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
