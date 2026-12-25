import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '../Button';
import { cn } from '../../lib/cn';
import '../EmptyState/EmptyState.css';

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  onRetry,
  retryLabel = 'Try again',
  className,
}) => (
  <div className={cn('dt-ui-state', className)} role="alert">
    <span className="dt-ui-state__icon dt-ui-state__icon--danger" aria-hidden="true">
      <AlertCircle size={18} />
    </span>
    <p className="dt-ui-state__title dt-ui-state__title--danger">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    )}
  </div>
);
