import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import '../Input/Input.css';
import './Select.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  value,
  onChange,
  error,
  helperText,
  required,
  disabled = false,
  id,
  className,
  'aria-label': ariaLabel,
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;
  const errorId = `${selectId}-error`;

  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 180,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedValue = value ?? options[0]?.value ?? '';
  const selected = options.find((o) => o.value === selectedValue) ?? options[0];

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ top: rect.bottom + 6, left: rect.left, width: Math.max(rect.width, 160) });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (
        triggerRef.current?.contains(e.target as Node) ||
        menuRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open, updatePos]);

  const handleSelect = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange?.(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        updatePos();
        setHighlighted(Math.max(0, options.findIndex((o) => o.value === selectedValue)));
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((i) => (i + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = options[highlighted];
      if (target) handleSelect(target);
    }
  };

  return (
    <div className={cn('dt-ui-field', className)}>
      {label && (
        <div className="dt-ui-field__label-row">
          <label htmlFor={selectId}>
            {label}
            {required && (
              <span className="dt-ui-field__required" aria-hidden="true">
                *
              </span>
            )}
          </label>
        </div>
      )}

      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel || label}
        aria-invalid={error ? 'true' : undefined}
        aria-errormessage={error ? errorId : undefined}
        className={cn('dt-ui-select-trigger', Boolean(error) && 'dt-ui-select-trigger--error')}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            updatePos();
            setHighlighted(Math.max(0, options.findIndex((o) => o.value === selectedValue)));
            setOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="dt-ui-select__value">
          {selected?.icon}
          <span>{selected?.label ?? 'Select...'}</span>
        </span>
        <ChevronDown
          size={15}
          className={cn('dt-ui-select__chevron', open && 'dt-ui-select__chevron--open')}
          aria-hidden="true"
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            className="dt-ui-select-menu"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === selectedValue;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  className={cn(
                    'dt-ui-select-option',
                    isSelected && 'dt-ui-select-option--selected',
                    idx === highlighted && 'dt-ui-select-option--highlighted'
                  )}
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => handleSelect(opt)}
                >
                  <span className="dt-ui-select__value">
                    {opt.icon}
                    <span>{opt.label}</span>
                  </span>
                  {isSelected && <Check size={14} aria-hidden="true" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}

      {error ? (
        <div id={errorId} className="dt-ui-field__error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : (
        helperText && <p className="dt-ui-field__helper">{helperText}</p>
      )}
    </div>
  );
};
