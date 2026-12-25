import React from 'react';
import { cn } from '../../lib/cn';
import './StatusBadge.css';

export type IssueStatus = 'Draft' | 'In-progress' | 'In-review' | 'Completed';

export interface StatusIconProps {
  size?: number;
  className?: string;
}

export const StatusIconDraft: React.FC<StatusIconProps> = ({ size = 14, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.4 2.4" strokeLinecap="round" />
  </svg>
);

export const StatusIconInProgress: React.FC<StatusIconProps> = ({ size = 14, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 1.8 A 6.2 6.2 0 0 1 8 14.2 Z" fill="currentColor" />
  </svg>
);

export const StatusIconInReview: React.FC<StatusIconProps> = ({ size = 14, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 1.8 A 6.2 6.2 0 1 1 1.8 8 L8 8 Z" fill="currentColor" />
  </svg>
);

export const StatusIconCompleted: React.FC<StatusIconProps> = ({ size = 14, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <circle cx="8" cy="8" r="7.2" fill="currentColor" />
    <path d="M4.8 8.1 L6.9 10.3 L11.2 5.8" stroke="var(--dt-color-brand-foreground)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: string;
  iconOnly?: boolean;
}

function resolveStatus(status: string) {
  const norm = (status || '').trim().toLowerCase().replace(/_/g, ' ');
  if (norm === 'in-progress' || norm === 'in progress') {
    return { key: 'in-progress', label: 'In-progress', icon: <StatusIconInProgress /> };
  }
  if (norm === 'in-review' || norm === 'in review') {
    return { key: 'in-review', label: 'In-review', icon: <StatusIconInReview /> };
  }
  if (norm === 'completed' || norm === 'done' || norm === 'closed' || norm === 'resolved') {
    return { key: 'completed', label: 'Completed', icon: <StatusIconCompleted /> };
  }
  return { key: 'draft', label: 'Draft', icon: <StatusIconDraft /> };
}

export const StatusBadge = React.forwardRef<HTMLSpanElement, StatusBadgeProps>(
  ({ status, iconOnly = false, className, onClick, ...rest }, ref) => {
    const cfg = resolveStatus(status);
    return (
      <span
        ref={ref}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        title={iconOnly ? cfg.label : undefined}
        aria-label={iconOnly ? cfg.label : undefined}
        onClick={onClick}
        className={cn(
          'dt-ui-status',
          `dt-ui-status--${cfg.key}`,
          iconOnly && 'dt-ui-status--icon-only',
          Boolean(onClick) && 'dt-ui-status--clickable',
          className
        )}
        {...rest}
      >
        {cfg.icon}
        {!iconOnly && <span>{cfg.label}</span>}
      </span>
    );
  }
);

StatusBadge.displayName = 'StatusBadge';
