import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import './Modal.css';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidth?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = '540px',
  footer,
  children,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="dt-ui-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="dt-ui-modal"
        style={{ maxWidth }}
      >
        <div className="dt-ui-modal__header">
          <div className="dt-ui-modal__heading">
            {icon && <span className="dt-ui-modal__icon">{icon}</span>}
            <div>
              <h2 id={titleId} className="dt-ui-modal__title">
                {title}
              </h2>
              {subtitle && <p className="dt-ui-modal__subtitle">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            className="dt-ui-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="dt-ui-modal__body">{children}</div>

        {footer && <div className="dt-ui-modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};
