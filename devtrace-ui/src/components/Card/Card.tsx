import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import './Card.css';

export type CardVariant = 'default' | 'elevated' | 'ghost' | 'danger';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  variant?: CardVariant;
  clickable?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  headerDivider?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      title,
      subtitle,
      icon,
      actions,
      variant = 'default',
      clickable = false,
      collapsible = false,
      defaultCollapsed = false,
      headerDivider = false,
      className,
      children,
      onClick,
      ...rest
    },
    ref
  ) => {
    const [collapsed, setCollapsed] = useState(defaultCollapsed);
    const isInteractive = clickable || Boolean(onClick);
    const hasHeader = Boolean(title || subtitle || icon || actions || collapsible);

    return (
      <div
        ref={ref}
        onClick={onClick}
        role={isInteractive ? 'button' : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        onKeyDown={
          isInteractive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick?.(e as unknown as React.MouseEvent<HTMLDivElement>);
                }
              }
            : undefined
        }
        className={cn(
          'dt-ui-card',
          variant !== 'default' && `dt-ui-card--${variant}`,
          isInteractive && 'dt-ui-card--clickable',
          className
        )}
        {...rest}
      >
        {hasHeader && (
          <div
            className={cn(
              'dt-ui-card__header',
              headerDivider && !collapsed && Boolean(children) && 'dt-ui-card__header--divider'
            )}
          >
            <div className="dt-ui-card__heading">
              {icon && <span className="dt-ui-card__icon">{icon}</span>}
              <div>
                {title && <h3 className="dt-ui-card__title">{title}</h3>}
                {subtitle && <p className="dt-ui-card__subtitle">{subtitle}</p>}
              </div>
            </div>
            <div className="dt-ui-card__actions">
              {actions}
              {collapsible && (
                <button
                  type="button"
                  className="dt-ui-card__collapse"
                  aria-expanded={!collapsed}
                  aria-label={collapsed ? 'Expand card' : 'Collapse card'}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCollapsed((prev) => !prev);
                  }}
                >
                  <ChevronDown
                    size={14}
                    className={cn('dt-ui-card__chevron', collapsed && 'dt-ui-card__chevron--collapsed')}
                  />
                </button>
              )}
            </div>
          </div>
        )}
        {!collapsed && children}
      </div>
    );
  }
);

Card.displayName = 'Card';
