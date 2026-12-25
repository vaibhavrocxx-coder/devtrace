import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  action?: ToastAction;
}

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  action?: ToastAction;
  closing?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, closing: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 250);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', options?: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        const next = [...prev, { id, type, message, action: options?.action }];
        // Keep max 2 visible; trim oldest for minimal clutter
        return next.length > 2 ? next.slice(next.length - 2) : next;
      });
      setTimeout(() => removeToast(id), 3200);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          zIndex: 1800,
          maxWidth: 'calc(100vw - 32px)',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => {
          const iconColor =
            toast.type === 'error'
              ? 'var(--dt-red-base)'
              : toast.type === 'success'
                ? 'var(--dt-green-base)'
                : 'var(--dt-white)';

          const iconBg =
            toast.type === 'error'
              ? 'var(--dt-red-bg)'
              : toast.type === 'success'
                ? 'var(--dt-green-bg)'
                : 'var(--dt-pill-subtle-bg)';

          return (
            <div
              key={toast.id}
              className={`dt-toast-item ${toast.closing ? 'is-closing' : ''}`.trim()}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 9999,
                  background: iconBg,
                  color: iconColor,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {toast.type === 'success' && <CheckCircle2 size={14} />}
                {toast.type === 'error' && <AlertCircle size={14} />}
                {toast.type === 'info' && <Info size={13} />}
              </span>

              <span style={{ lineHeight: 1.35, whiteSpace: 'nowrap' }}>{toast.message}</span>

              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    removeToast(toast.id);
                  }}
                  style={{
                    background: 'var(--dt-pill-subtle-bg)',
                    border: 'none',
                    borderRadius: 9999,
                    color: 'inherit',
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 10px',
                    cursor: 'pointer',
                    marginLeft: 2,
                  }}
                >
                  {toast.action.label}
                </button>
              )}

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                className="dt-toast-close"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};
