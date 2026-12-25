import React from 'react';
import { cn } from '../../lib/cn';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      loading = false,
      icon,
      trailingIcon,
      className,
      disabled,
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={cn(
          'dt-ui-btn',
          `dt-ui-btn--${variant}`,
          size !== 'md' && `dt-ui-btn--${size}`,
          fullWidth && 'dt-ui-btn--full',
          className
        )}
        {...rest}
      >
        {loading && (
          <span className="dt-ui-btn__spinner-wrap" aria-hidden="true">
            <span className="dt-ui-spinner" />
          </span>
        )}
        <span className={cn('dt-ui-btn__content', loading && 'dt-ui-btn__content--hidden')}>
          {icon}
          <span>{children}</span>
          {trailingIcon}
        </span>
      </button>
    );
  }
);

Button.displayName = 'Button';
