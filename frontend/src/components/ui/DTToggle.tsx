import React from 'react';

export interface DTToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  variant?: 'default' | 'primary';
  className?: string;
  'aria-label'?: string;
}

export const DTToggle: React.FC<DTToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  variant = 'primary',
  className = '',
  'aria-label': ariaLabel,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={`dt-toggle ${variant === 'primary' ? 'dt-toggle-primary' : ''} ${
        checked ? 'checked' : ''
      } ${className}`.trim()}
    >
      <span className="dt-toggle-thumb" />
    </button>
  );
};
