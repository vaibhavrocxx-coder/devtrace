import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { DTButton } from '../ui/DTButton';

export type LoadingStateVariant =
  | 'rows'
  | 'cards'
  | 'dashboard'
  | 'table'
  | 'detail'
  | 'minimal';

/**
 * Polished, zero-CLS skeleton loading states matching DevTrace monochrome token surfaces.
 * Provides immediate structural feedback during data hydration.
 */
export const LoadingStateComponent: React.FC<{
  label?: string;
  rows?: number;
  variant?: LoadingStateVariant;
}> = ({ label, rows = 4, variant = 'rows' }) => {
  if (variant === 'dashboard') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="dt-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="dt-skeleton" style={{ width: 90, height: 14 }} />
                <div className="dt-skeleton" style={{ width: 28, height: 28, borderRadius: 8 }} />
              </div>
              <div className="dt-skeleton" style={{ width: 64, height: 32 }} />
              <div className="dt-skeleton" style={{ width: 140, height: 12 }} />
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16 }}>
          <div className="dt-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, minHeight: 280 }}>
            <div className="dt-skeleton" style={{ width: 160, height: 18 }} />
            <div className="dt-skeleton" style={{ width: '100%', height: 200, borderRadius: 8 }} />
          </div>
          <div className="dt-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 280 }}>
            <div className="dt-skeleton" style={{ width: 180, height: 18 }} />
            {[1, 2, 3, 4].map((j) => (
              <div key={j} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div className="dt-skeleton" style={{ width: '60%', height: 16 }} />
                <div className="dt-skeleton" style={{ width: 70, height: 20, borderRadius: 12 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'cards') {
    const count = Math.max(3, rows);
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20, width: '100%' }}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="dt-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="dt-skeleton" style={{ width: 140, height: 20 }} />
              <div className="dt-skeleton" style={{ width: 60, height: 20, borderRadius: 12 }} />
            </div>
            <div className="dt-skeleton" style={{ width: '90%', height: 14 }} />
            <div className="dt-skeleton" style={{ width: '65%', height: 14 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--dt-border-subtle)' }}>
              <div className="dt-skeleton" style={{ width: 80, height: 16 }} />
              <div className="dt-skeleton" style={{ width: 50, height: 16 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
        <div className="dt-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 240 }}>
              <div className="dt-skeleton" style={{ width: 100, height: 14 }} />
              <div className="dt-skeleton" style={{ width: '70%', height: 28 }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="dt-skeleton" style={{ width: 90, height: 36, borderRadius: 6 }} />
              <div className="dt-skeleton" style={{ width: 90, height: 36, borderRadius: 6 }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div className="dt-skeleton" style={{ width: 80, height: 24, borderRadius: 12 }} />
            <div className="dt-skeleton" style={{ width: 110, height: 24, borderRadius: 12 }} />
            <div className="dt-skeleton" style={{ width: 90, height: 24, borderRadius: 12 }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20 }}>
          <div className="dt-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, minHeight: 260 }}>
            <div className="dt-skeleton" style={{ width: 140, height: 20 }} />
            <div className="dt-skeleton" style={{ width: '100%', height: 16 }} />
            <div className="dt-skeleton" style={{ width: '92%', height: 16 }} />
            <div className="dt-skeleton" style={{ width: '75%', height: 16 }} />
          </div>
          <div className="dt-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="dt-skeleton" style={{ width: 120, height: 20 }} />
            {[1, 2, 3, 4].map((k) => (
              <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="dt-skeleton" style={{ width: 70, height: 12 }} />
                <div className="dt-skeleton" style={{ width: 120, height: 16 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'minimal') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 8px' }}>
        <div
          className="dt-pulse-indicator"
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: 'var(--dt-secondary)',
          }}
        />
        <span style={{ fontSize: 13, color: 'var(--dt-secondary)' }}>
          {label || 'Loading...'}
        </span>
      </div>
    );
  }

  return (
    <div className="dt-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 12px', borderBottom: '1px solid var(--dt-border-subtle)' }}>
        <div className="dt-skeleton" style={{ width: 70, height: 14 }} />
        <div className="dt-skeleton" style={{ flex: 1, height: 14 }} />
        <div className="dt-skeleton" style={{ width: 80, height: 14 }} />
        <div className="dt-skeleton" style={{ width: 80, height: 14 }} />
        <div className="dt-skeleton" style={{ width: 100, height: 14 }} />
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 12px' }}>
          <div className="dt-skeleton" style={{ width: 60, height: 18, borderRadius: 4 }} />
          <div className="dt-skeleton" style={{ flex: 1, height: 16 }} />
          <div className="dt-skeleton" style={{ width: 75, height: 22, borderRadius: 12 }} />
          <div className="dt-skeleton" style={{ width: 70, height: 22, borderRadius: 12 }} />
          <div className="dt-skeleton" style={{ width: 90, height: 14 }} />
        </div>
      ))}
    </div>
  );
};

export const LoadingState = React.memo(LoadingStateComponent);

export const EmptyStateComponent: React.FC<{
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '32px 20px',
        gap: 10,
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          border: '1px solid var(--dt-border-subtle)',
          background: 'var(--dt-bg-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--dt-secondary)',
        }}
      >
        {icon || <Inbox size={18} />}
      </div>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--dt-white)' }}>
        {title}
      </h3>
      {description && (
        <p style={{ margin: 0, fontSize: 13, color: 'var(--dt-secondary)', maxWidth: 380 }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
};

export const EmptyState = React.memo(EmptyStateComponent);

export const ErrorStateComponent: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => {
  return (
    <div
      className="dt-card dt-card-danger"
      role="alert"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '28px 20px',
        gap: 10,
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: '50%',
          background: 'var(--dt-red-bg)',
          border: '1px solid var(--dt-red-border)',
          color: 'var(--dt-red-text)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AlertCircle size={20} />
      </div>
      <p style={{ margin: 0, fontSize: 13.5, color: 'var(--dt-red-text)', fontWeight: 600 }}>
        {message}
      </p>
      {onRetry && (
        <DTButton variant="outline" size="sm" onClick={onRetry}>
          Try again
        </DTButton>
      )}
    </div>
  );
};

export const ErrorState = React.memo(ErrorStateComponent);
