import React from 'react';
import { Spinner } from 'soodoh-ui';

export interface DTButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

export const DTButtonComponent: React.FC<DTButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  icon,
  trailingIcon,
  className = '',
  disabled,
  type = 'button',
  style,
  ...rest
}) => {
  const sizeClass =
    size === 'xs'
      ? 'dt-btn-xs'
      : size === 'sm'
        ? 'dt-btn-sm'
        : size === 'lg'
          ? 'dt-btn-lg'
          : '';

  const classes = [
    'dt-btn',
    `dt-btn-${variant}`,
    sizeClass,
    fullWidth ? 'dt-btn-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Prevent duplicate '+' when an icon is passed alongside "+ Label"
  const normalizedChildren =
    icon && typeof children === 'string' && children.trim().startsWith('+ ')
      ? children.trim().slice(2)
      : children;

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      style={{ position: 'relative', ...style }}
      {...rest}
    >
      {loading && (
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Spinner size={14} />
        </span>
      )}
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          visibility: loading ? 'hidden' : 'visible',
        }}
      >
        {icon && <span className="dt-btn-icon">{icon}</span>}
        <span>{normalizedChildren}</span>
        {trailingIcon && <span className="dt-btn-icon">{trailingIcon}</span>}
      </span>
    </button>
  );
};

export const DTButton = React.memo(DTButtonComponent);
