import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Palette, X } from 'lucide-react';

interface ColorComboboxProps {
  id: string;
  value: string;
  onChange: (nextColor: string) => void;
  savedColors: string[];
  onSaveColor: (color: string) => void;
  onRemoveSavedColor: (color: string) => void;
  placeholder?: string;
  compact?: boolean;
  ariaLabel?: string;
}

export const ColorCombobox: React.FC<ColorComboboxProps> = ({
  id,
  value,
  onChange,
  savedColors,
  onSaveColor,
  onRemoveSavedColor,
  placeholder = 'Ex: Preto Fosco, Branco, Azul...',
  compact = false,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const filteredColors = useMemo(() => {
    const query = value.trim().toLocaleLowerCase('pt-BR');
    if (!query) return savedColors;
    const exactMatch = savedColors.some((c) => c.toLocaleLowerCase('pt-BR') === query);
    if (exactMatch) return savedColors;
    return savedColors.filter((c) => c.toLocaleLowerCase('pt-BR').includes(query));
  }, [savedColors, value]);

  const commitColor = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed) {
      onSaveColor(trimmed);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        {!compact && (
          <Palette className="w-4 h-4 text-[var(--color-accent)] absolute left-3 pointer-events-none" />
        )}
        <input
          id={id}
          type="text"
          aria-label={ariaLabel}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onBlur={() => {
            commitColor(value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitColor(value);
              setOpen(false);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={
            compact
              ? 'input-3dl min-h-[36px] py-1 pl-2.5 pr-7 text-xs'
              : 'input-3dl pl-9 pr-9'
          }
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Abrir lista de cores salvas"
          onClick={() => setOpen((prev) => !prev)}
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer ${
            compact ? 'w-6 h-6' : 'w-7 h-7'
          }`}
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-xl overflow-hidden">
          {filteredColors.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-[var(--text-muted)]">
              {value.trim()
                ? `Pressione Enter ou saia do campo para salvar "${value.trim()}".`
                : 'Nenhuma cor salva ainda. Digite uma cor para salvar automaticamente.'}
            </div>
          ) : (
            <ul className="max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)]/40">
              {filteredColors.map((color) => {
                const isSelected =
                  color.toLocaleLowerCase('pt-BR') === value.trim().toLocaleLowerCase('pt-BR');
                return (
                  <li
                    key={color}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-[var(--primary-soft-bg)] text-white font-semibold'
                        : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onChange(color);
                        setOpen(false);
                      }}
                      className="flex-1 text-left truncate cursor-pointer py-0.5"
                    >
                      {color}
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onRemoveSavedColor(color);
                      }}
                      title={`Excluir cor "${color}"`}
                      aria-label={`Excluir cor ${color}`}
                      className="p-1 rounded-md text-[var(--text-muted)] hover:text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
