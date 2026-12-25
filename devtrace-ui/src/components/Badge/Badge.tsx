import React from 'react';
import { cn } from '../../lib/cn';
import './Badge.css';

export type BadgeVariant =
  | 'default'
  | 'solid'
  | 'outline'
  | 'muted'
  | 'red'
  | 'blue'
  | 'amber'
  | 'green'
  | 'slate';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'default', icon, className, ...rest }, ref) => (
    <span
      ref={ref}
      className={cn('dt-ui-badge', variant !== 'default' && `dt-ui-badge--${variant}`, className)}
      {...rest}
    >
      {icon}
      <span>{children}</span>
    </span>
  )
);

Badge.displayName = 'Badge';
