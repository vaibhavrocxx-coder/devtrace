import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface DTModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const DTModal: React.FC<DTModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = '540px',
  children,
  footer,
}) => {
  const titleId = useId();
  const [rendered, setRendered] = useState(open);
  const [isClosing, setIsClosing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setRendered(true);
      setIsClosing(false);
    } else if (rendered) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setRendered(false);
        setIsClosing(false);
        previousFocusRef.current?.focus?.();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [open, rendered]);

  // Auto-focus first interactive element when opened
  useEffect(() => {
    if (!open || !rendered || isClosing) return;
    const frame = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      const focusable = container.querySelectorAll<HTMLElement>(
        'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        // Prefer first input/textarea if present, otherwise first button
        const firstInput = Array.from(focusable).find(
          (el) => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
        );
        (firstInput || container)?.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, rendered, isClosing]);

  // Escape & Focus Trap
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && containerRef.current) {
        const focusable = containerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!rendered || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`dt-modal-backdrop ${isClosing ? 'is-closing' : ''}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className={`dt-modal-container ${isClosing ? 'is-closing' : ''}`.trim()}
        style={{ maxWidth, outline: 'none' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            padding: '20px 24px 12px',
            borderBottom: 'none',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {icon && (
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 9999,
                  border: 'none',
                  background: 'var(--dt-chip-bg)',
                  boxShadow: 'var(--dt-chip-shadow)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--dt-white)',
                  flexShrink: 0,
                }}
              >
                {icon}
              </div>
            )}
            <div>
              <h2
                id={titleId}
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                  lineHeight: 1.25,
                }}
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  style={{
                    margin: '2px 0 0 0',
                    fontSize: 12.5,
                    color: 'var(--dt-secondary)',
                  }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'var(--dt-pill-subtle-bg)',
              border: 'none',
              color: 'var(--dt-secondary)',
              cursor: 'pointer',
              width: 32,
              height: 32,
              borderRadius: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'background-color 140ms ease, color 140ms ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--dt-white)';
              e.currentTarget.style.background = 'var(--dt-bg-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--dt-secondary)';
              e.currentTarget.style.background = 'var(--dt-pill-subtle-bg)';
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: '8px 24px 16px',
            overflowY: 'auto',
            flex: 1,
          }}
        >
          {children}
        </div>

        {footer && (
          <div
            style={{
              padding: '12px 24px 20px',
              borderTop: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0,
              background: 'transparent',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
