import React, { useRef, useState } from 'react';
import './NeumorphicSearchBar.css';

export interface NeumorphicSearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  ariaLabel?: string;
}

export const NeumorphicSearchBar: React.FC<NeumorphicSearchBarProps> = ({
  placeholder = 'Search...',
  value,
  onChange,
  onSearch,
  ariaLabel = 'Search',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [internalValue, setInternalValue] = useState('');

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    if (!isControlled) {
      setInternalValue(next);
    }
    onChange?.(next);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearch?.(currentValue.trim());
  };

  return (
    <div className="nsb-stage">
      <form
        className="nsb-shell"
        role="search"
        onSubmit={handleSubmit}
        onClick={() => inputRef.current?.focus()}
      >
        <div className="nsb-inner">
          <svg
            className="nsb-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.2" y2="16.2" />
          </svg>

          <input
            ref={inputRef}
            type="search"
            className="nsb-input"
            placeholder={placeholder}
            value={currentValue}
            onChange={handleChange}
            aria-label={ariaLabel}
            autoComplete="off"
          />
        </div>
      </form>
    </div>
  );
};

export default NeumorphicSearchBar;
