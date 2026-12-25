import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconChevronDown } from 'soodoh-ui';
import { AlertCircle } from 'lucide-react';
import {
  StatusIconDraft,
  StatusIconInProgress,
  StatusIconInReview,
  StatusIconCompleted,
} from './DTBadge';

export interface DTSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface DTSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label?: string;
  options: DTSelectOption[];
  error?: string;
  helperText?: string;
  leadingIcon?: React.ReactNode;
  onChange?: (value: string) => void;
}

const OPTION_DOT_COLORS: Record<string, string> = {
  High: 'var(--dt-red-base)',
  Medium: 'var(--dt-amber-base)',
  Low: 'var(--dt-slate-base)',
  Bug: 'var(--dt-red-base)',
  Feature: 'var(--dt-blue-base)',
  Task: 'var(--dt-slate-base)',
  Other: 'var(--dt-amber-base)',
};

const renderOptionAffordance = (opt?: DTSelectOption) => {
  if (!opt) return null;
  if (opt.icon) {
    return (
      <span
        style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
        aria-hidden="true"
      >
        {opt.icon}
      </span>
    );
  }

  const norm = (opt.value || opt.label || '').trim().toLowerCase().replace(/_/g, ' ');

  if (norm === 'draft' || norm === 'open') {
    return <StatusIconDraft size={14} style={{ color: 'var(--dt-secondary)', flexShrink: 0 }} />;
  }
  if (norm === 'in progress' || norm === 'in-progress' || norm === 'progress') {
    return <StatusIconInProgress size={14} style={{ color: 'var(--dt-amber-base)', flexShrink: 0 }} />;
  }
  if (norm === 'in review' || norm === 'in-review' || norm === 'review') {
    return <StatusIconInReview size={14} style={{ color: 'var(--dt-blue-base)', flexShrink: 0 }} />;
  }
  if (
    norm === 'completed' ||
    norm === 'resolved' ||
    norm === 'closed' ||
    norm === 'done' ||
    norm === 'active'
  ) {
    return <StatusIconCompleted size={14} style={{ color: 'var(--dt-green-base)', flexShrink: 0 }} />;
  }

  const dotColor = OPTION_DOT_COLORS[opt.value] || OPTION_DOT_COLORS[opt.label];
  if (dotColor) {
    return (
      <span
        style={{
          width: 6.5,
          height: 6.5,
          borderRadius: '50%',
          background: dotColor,
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
    );
  }

  return null;
};

export const DTSelect: React.FC<DTSelectProps> = ({
  label,
  options,
  error,
  helperText,
  leadingIcon,
  required,
  id,
  value,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  onChange,
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;
  const errorId = `${selectId}-error`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 180 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedValue = value !== undefined ? String(value) : options[0]?.value ?? '';
  const selectedOption =
    options.find((opt) => opt.value === selectedValue) ?? options[0];

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 38 + 12, 250);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 14 && rect.top > estimatedHeight;

    if (openUpward) {
      setMenuPosition({
        bottom: window.innerHeight - rect.top + 6,
        left: rect.left,
        width: Math.max(rect.width, 150),
      });
    } else {
      setMenuPosition({
        top: rect.bottom + 6,
        left: rect.left,
        width: Math.max(rect.width, 150),
      });
    }
  }, [options.length]);

  const openDropdown = useCallback(() => {
    if (disabled || options.length === 0) return;
    updatePosition();
    const currentIdx = options.findIndex((o) => o.value === selectedValue);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    setOpen(true);
  }, [disabled, options, selectedValue, updatePosition]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeDropdown();
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, closeDropdown, updatePosition]);

  const handleSelectOption = (opt: DTSelectOption) => {
    if (opt.disabled) return;
    onChange?.(opt.value);
    closeDropdown();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeDropdown();
      return;
    }

    if (e.key === 'Tab') {
      closeDropdown();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => {
        let next = prev;
        for (let i = 0; i < options.length; i++) {
          next = (next + 1) % options.length;
          if (!options[next]?.disabled) return next;
        }
        return prev;
      });
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => {
        let next = prev;
        for (let i = 0; i < options.length; i++) {
          next = (next - 1 + options.length) % options.length;
          if (!options[next]?.disabled) return next;
        }
        return prev;
      });
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const targetOpt = options[highlightedIndex];
      if (targetOpt && !targetOpt.disabled) {
        handleSelectOption(targetOpt);
      }
    }
  };

  return (
    <div className={`dt-field-group ${className}`}>
      {label && (
        <div className="dt-field-label">
          <label htmlFor={selectId}>
            {label}
            {required && (
              <span className="dt-required-mark" aria-hidden="true">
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
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel || label}
        aria-invalid={error ? 'true' : undefined}
        aria-errormessage={error ? errorId : undefined}
        className={`dt-soodoh-dropdown ${open ? 'is-open' : ''} ${error ? 'has-error' : ''}`}
        onClick={() => (open ? closeDropdown() : openDropdown())}
        onKeyDown={handleKeyDown}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minWidth: 0,
            flex: 1,
          }}
        >
          {leadingIcon && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--dt-secondary)',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}
          {renderOptionAffordance(selectedOption)}
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {selectedOption?.label ?? 'Select...'}
          </span>
        </span>

        <span className="dt-soodoh-dropdown-chevron" aria-hidden="true">
          <IconChevronDown size={15} />
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel || label}
            className="dt-soodoh-dropdown-menu"
            style={{
              position: 'fixed',
              top: menuPosition.top,
              bottom: menuPosition.bottom,
              left: menuPosition.left,
              width: menuPosition.width,
              zIndex: 2200,
            }}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === selectedValue;
              const isHighlighted = idx === highlightedIndex;

              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  className={`dt-soodoh-dropdown-option ${isSelected ? 'is-selected' : ''} ${
                    isHighlighted ? 'is-highlighted' : ''
                  }`}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => handleSelectOption(opt)}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {renderOptionAffordance(opt)}
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {opt.label}
                    </span>
                  </span>

                  {isSelected && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        color: 'var(--dt-white)',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      <IconCheck size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}

      {error && (
        <div id={errorId} className="dt-field-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {helperText && !error && <p className="dt-field-helper">{helperText}</p>}
    </div>
  );
};
