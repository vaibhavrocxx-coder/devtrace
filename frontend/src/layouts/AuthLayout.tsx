import React from 'react';
import { CheckCircle2, CircleDot, FolderKanban } from 'lucide-react';
import devtraceLogo from '../assets/logo.png';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
}) => {
  const highlights = [
    {
      icon: <CircleDot size={16} />,
      text: 'Track issues, bugs, and features across every sprint',
    },
    {
      icon: <FolderKanban size={16} />,
      text: 'Manage multiple repositories and local projects in one place',
    },
    {
      icon: <CheckCircle2 size={16} />,
      text: 'Ship faster with zero clutter and keyboard-first speed',
    },
  ];

  return (
    <div className="dt-auth-split-shell">
      {/* Left Panel: Branding & Value Proposition (desktop) */}
      <aside className="dt-auth-branding-panel" aria-label="DevTrace Branding">
        <div style={{ maxWidth: 440, margin: '0 auto', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 11,
                background: 'var(--dt-chip-bg)',
                boxShadow: 'var(--dt-chip-shadow)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <img
                src={devtraceLogo}
                alt="DevTrace Logo"
                className="dt-auth-brand-logo"
                style={{
                  height: 25,
                  width: 25,
                  objectFit: 'contain',
                  flexShrink: 0,
                  display: 'block',
                  userSelect: 'none',
                }}
              />
            </span>
            <span
              style={{
                fontSize: 24,
                fontWeight: 650,
                letterSpacing: '-0.025em',
                color: 'var(--dt-white)',
                lineHeight: 1,
                fontFamily: 'var(--dt-font-sans, sans-serif)',
                userSelect: 'none',
              }}
            >
              DevTrace
            </span>
          </div>

          <div
            style={{
              height: 1,
              background: 'var(--dt-border-subtle)',
              margin: '24px 0',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {highlights.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 13.5,
                  color: 'var(--dt-light)',
                }}
              >
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9999,
                    background: 'var(--dt-chip-bg)',
                    boxShadow: 'var(--dt-chip-shadow)',
                    border: 'none',
                    color: 'var(--dt-white)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          <blockquote
            style={{
              margin: '32px 0 0 0',
              padding: '15px 18px',
              border: 'none',
              background: 'var(--dt-bg-card)',
              backdropFilter: 'blur(20px) saturate(145%)',
              WebkitBackdropFilter: 'blur(20px) saturate(145%)',
              boxShadow: '0 10px 24px -10px rgba(0, 0, 0, 0.25)',
              borderRadius: 14,
              fontSize: 13,
              fontStyle: 'italic',
              color: 'var(--dt-secondary)',
              lineHeight: 1.55,
            }}
          >
            &ldquo;The developer project management tool that stays out of your way.&rdquo;
          </blockquote>
        </div>
      </aside>

      {/* Right Panel: Form Card */}
      <div className="dt-auth-form-panel">
        <section className="dt-auth-card" aria-label={title}>
          <div className="dt-auth-mobile-brand">
            <img
              src={devtraceLogo}
              alt="DevTrace Logo"
              className="dt-auth-brand-logo"
              style={{
                height: 28,
                width: 'auto',
                objectFit: 'contain',
                flexShrink: 0,
                display: 'block',
                userSelect: 'none',
              }}
            />
            <span
              style={{
                fontSize: 20,
                fontWeight: 650,
                letterSpacing: '-0.025em',
                color: 'var(--dt-white)',
                lineHeight: 1,
              }}
            >
              DevTrace
            </span>
          </div>

          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: 'var(--dt-white)',
              }}
            >
              {title}
            </h2>
            <p
              style={{
                margin: '6px 0 0 0',
                fontSize: 13,
                color: 'var(--dt-secondary)',
              }}
            >
              {subtitle}
            </p>
          </div>

          {children}
        </section>
      </div>
    </div>
  );
};
