import React, { useState, useEffect, useRef, useId } from 'react';
import { 
  querySuggestions, 
  SuggestionCategory, 
  SuggestionItem 
} from '../utils/suggestionStore';
import { Sparkles, Clock, Check, ChevronDown } from 'lucide-react';

interface SmartAutocompleteInputProps {
  category: SuggestionCategory;
  value: string;
  onChange: (val: string) => void;
  onSelectSuggestion?: (item: SuggestionItem) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  icon?: React.ComponentType<{ className?: string }>;
  id?: string;
  name?: string;
  helperText?: string;
}

const CATEGORY_LABELS: Record<SuggestionCategory, string> = {
  clients: 'Clientes',
  vehicles: 'Veículos',
  services: 'Serviços & Mão de Obra',
  parts: 'Peças & Itens',
  mechanics: 'Mecânicos',
};

export const SmartAutocompleteInput: React.FC<SmartAutocompleteInputProps> = ({
  category,
  value,
  onChange,
  onSelectSuggestion,
  placeholder,
  label,
  required,
  disabled,
  className = '',
  inputClassName = '',
  icon: IconComponent,
  id,
  name,
  helperText,
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  // Carrega sugestões sempre que o valor mudar ou abrir o dropdown
  useEffect(() => {
    if (isOpen) {
      const results = querySuggestions(category, value, 8);
      setSuggestions(results);
      setSelectedIndex(-1);
    }
  }, [category, value, isOpen]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (item: SuggestionItem) => {
    onChange(item.text);
    if (onSelectSuggestion) {
      onSelectSuggestion(item);
    }
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        e.preventDefault();
        handleSelect(suggestions[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  // Destaca a parte que coincide com o texto digitado
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <span key={index} className="text-amber-600 font-semibold underline decoration-amber-400">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {IconComponent && (
          <div className="absolute left-3 pointer-events-none text-slate-400">
            <IconComponent className="w-4 h-4" />
          </div>
        )}

        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="text"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className={`w-full rounded-lg border border-slate-300 bg-white py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-all focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-100 disabled:text-slate-400 ${
            IconComponent ? 'pl-9' : 'pl-3'
          } pr-8 ${inputClassName}`}
        />

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => {
            setIsOpen((prev) => !prev);
            inputRef.current?.focus();
          }}
          className="absolute right-2 text-slate-400 hover:text-slate-600 p-1 rounded transition-colors"
          title="Ver sugestões salvas"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-600' : ''}`} />
        </button>
      </div>

      {helperText && <p className="text-xs text-slate-500 mt-1">{helperText}</p>}

      {/* Dropdown de Sugestões Inteligentes */}
      {isOpen && !disabled && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 max-h-72 flex flex-col">
          {/* Cabeçalho do Dropdown */}
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <div className="flex items-center gap-1.5 text-amber-700">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Memória Inteligente: {CATEGORY_LABELS[category]}</span>
            </div>
            <span className="text-[10px] text-slate-400">
              {suggestions.length} {suggestions.length === 1 ? 'salvo' : 'salvos'}
            </span>
          </div>

          {/* Lista de Sugestões */}
          <div className="overflow-y-auto divide-y divide-slate-50 py-1">
            {suggestions.length === 0 ? (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-slate-500">Nenhum termo pré-gravado para "{value}".</p>
                <p className="text-[11px] text-amber-600 mt-1 font-medium">
                  Ao salvar a ordem/estoque, "{value}" será memorizado automaticamente!
                </p>
              </div>
            ) : (
              suggestions.map((item, index) => {
                const isSelected = index === selectedIndex;
                const isExactMatch = item.text.trim().toLowerCase() === value.trim().toLowerCase();

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-amber-50/80 text-amber-950'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium truncate">
                          {highlightMatch(item.text, value)}
                        </span>
                        {isExactMatch && (
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      {item.secondaryText && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {item.secondaryText}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.extraValue !== undefined && item.extraValue > 0 && (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          R$ {item.extraValue.toFixed(2)}
                        </span>
                      )}
                      <span
                        className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded"
                        title={`Usado ${item.usageCount} vez(es)`}
                      >
                        <Clock className="w-2.5 h-2.5 text-slate-400" />
                        {item.usageCount}x
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Rodapé informativo */}
          <div className="px-3 py-1 bg-slate-50/80 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Use ↑↓ para navegar e Enter para escolher</span>
            <span className="text-amber-600 font-medium">Auto-aprende com o uso</span>
          </div>
        </div>
      )}
    </div>
  );
};
