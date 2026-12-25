import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../lib/cn';
import './EmptyState.css';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => (
  <div className={cn('dt-ui-state', className)}>
    <span className="dt-ui-state__icon" aria-hidden="true">
      {icon || <Inbox size={18} />}
    </span>
    <h3 className="dt-ui-state__title">{title}</h3>
    {description && <p className="dt-ui-state__desc">{description}</p>}
    {action}
  </div>
);
