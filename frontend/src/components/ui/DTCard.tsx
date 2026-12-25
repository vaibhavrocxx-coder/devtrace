import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DTCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  headerContent?: React.ReactNode;
  variant?: 'default' | 'elevated' | 'ghost' | 'danger';
  clickable?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  headerDivider?: boolean;
  padding?: string;
}

export const DTCardComponent: React.FC<DTCardProps> = ({
  title,
  subtitle,
  icon,
  actions,
  headerContent,
  variant = 'default',
  clickable = false,
  collapsible = false,
  defaultCollapsed = false,
  headerDivider = false,
  padding,
  className = '',
  style,
  children,
  onClick,
  ...rest
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const isInteractive = clickable || Boolean(onClick);

  const variantClass =
    variant === 'elevated'
      ? 'dt-card-elevated'
      : variant === 'ghost'
        ? 'dt-card-ghost'
        : variant === 'danger'
          ? 'dt-card-danger'
          : '';

  return (
    <div
      className={`dt-card ${variantClass} ${isInteractive ? 'dt-card-clickable' : ''} ${className}`.trim()}
      style={{ ...(padding ? { padding } : {}), ...style }}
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
      {...rest}
    >
      {headerContent ? (
        <div
          style={{
            paddingBottom: 12,
            marginBottom: !collapsed && children ? 14 : 0,
            borderBottom: !collapsed && children ? '1px solid var(--dt-border-subtle)' : 'none',
          }}
        >
          {headerContent}
        </div>
      ) : (
        (title || actions || icon || collapsible) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              paddingBottom: headerDivider && !collapsed && children ? 12 : 0,
              marginBottom: !collapsed && children ? 12 : 0,
              borderBottom:
                headerDivider && !collapsed && children
                  ? '1px solid var(--dt-border-subtle)'
                  : 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {icon && (
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9999,
                    border: 'none',
                    background: 'var(--dt-chip-bg)',
                    boxShadow: 'var(--dt-chip-shadow)',
                    color: 'var(--dt-white)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {icon}
                </span>
              )}
              <div>
                {title && <h3 className="dt-section-heading">{title}</h3>}
                {subtitle && (
                  <p
                    style={{
                      margin: '1px 0 0 0',
                      fontSize: 11.5,
                      color: 'var(--dt-secondary)',
                    }}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              {actions}
              {collapsible && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCollapsed((prev) => !prev);
                  }}
                  aria-expanded={!collapsed}
                  aria-label={collapsed ? 'Expand card section' : 'Collapse card section'}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--dt-border-subtle)',
                    borderRadius: 'var(--dt-radius-sm)',
                    width: 28,
                    height: 28,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--dt-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronDown
                    size={14}
                    style={{
                      transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                      transition: 'transform 0.18s var(--ease-spring)',
                    }}
                  />
                </button>
              )}
            </div>
          </div>
        )
      )}
      {!collapsed && children}
    </div>
  );
};

export const DTCard = React.memo(DTCardComponent);
