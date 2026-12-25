import React from 'react';
import { cn } from '../../lib/cn';
import './Switch.css';

export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onChange, disabled = false, className, ...rest }, ref) => (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={cn('dt-ui-switch', checked && 'dt-ui-switch--checked', className)}
      {...rest}
    >
      <span className="dt-ui-switch__thumb" aria-hidden="true" />
    </button>
  )
);

Switch.displayName = 'Switch';
