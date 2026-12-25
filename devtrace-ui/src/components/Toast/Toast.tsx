import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import './Toast.css';

export type ToastType = 'info' | 'success' | 'error';

export interface ToastProps {
  type?: ToastType;
  message: string;
  closing?: boolean;
  onDismiss?: () => void;
  className?: string;
}

export const Toast: React.FC<ToastProps> = ({
  type = 'info',
  message,
  closing = false,
  onDismiss,
  className,
}) => (
  <div
    role="status"
    aria-live="polite"
    className={cn('dt-ui-toast', closing && 'dt-ui-toast--closing', className)}
  >
    <span
      className={cn(
        'dt-ui-toast__icon',
        type === 'success' && 'dt-ui-toast__icon--success',
        type === 'error' && 'dt-ui-toast__icon--error'
      )}
      aria-hidden="true"
    >
      {type === 'success' && <CheckCircle2 size={14} />}
      {type === 'error' && <AlertCircle size={14} />}
      {type === 'info' && <Info size={13} />}
    </span>
    <span>{message}</span>
    {onDismiss && (
      <button
        type="button"
        className="dt-ui-toast__close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={13} />
      </button>
    )}
  </div>
);
