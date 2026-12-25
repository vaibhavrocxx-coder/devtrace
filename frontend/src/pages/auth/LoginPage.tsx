import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { DTInput } from '../../components/ui/DTInput';
import { DTButton } from '../../components/ui/DTButton';
import { DTModal } from '../../components/ui/DTModal';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/feedback/ToastContext';
import { ApiRequestError } from '../../services/api';

export const LoginPage: React.FC = () => {
  const { loginUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotError, setForgotError] = useState('');

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) {
      setForgotError('Please enter your email address or user ID.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      // Simulate recovery dispatch
      await new Promise((resolve) => setTimeout(resolve, 600));
      setForgotSubmitted(true);
      showToast('Password recovery instructions sent to your email.', 'success');
    } catch {
      setForgotError('Failed to send recovery link. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const errs: Record<string, string> = {};

    if (!identifier.trim()) {
      errs.identifier = 'Email ID or User ID is required.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const loggedInUser = await loginUser(identifier.trim(), password, rememberMe);
      showToast('Welcome back to DevTrace.', 'success');
      if (!loggedInUser.profile_completed) {
        navigate('/profile-setup');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setAuthError(err.message || 'Invalid credentials.');
      } else if (err instanceof Error) {
        setAuthError(err.message || 'Unable to connect to server.');
      } else {
        setAuthError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to DevTrace"
      subtitle="Welcome back! Continue to your workspace."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        {authError && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--dt-radius-md)',
              border: '1px solid var(--dt-red-border)',
              background: 'var(--dt-red-bg)',
              color: 'var(--dt-red-text)',
              fontSize: 13,
              textAlign: 'center',
            }}
          >
            {authError}
          </div>
        )}

        <DTInput
          label="Email ID or User ID"
          name="identifier"
          placeholder="Enter your email ID or user ID"
          autoComplete="username"
          required
          value={identifier}
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (fieldErrors.identifier) {
              setFieldErrors((prev) => ({ ...prev, identifier: '' }));
            }
          }}
          error={fieldErrors.identifier}
          leadingIcon={<User size={16} />}
        />

        <DTInput
          label="Password"
          name="password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: '' }));
            }
          }}
          error={fieldErrors.password}
          leadingIcon={<Lock size={16} />}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 13,
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{
                position: 'absolute',
                opacity: 0,
                width: 1,
                height: 1,
                pointerEvents: 'none',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                width: 16,
                height: 16,
                borderRadius: 5,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                background: rememberMe ? 'var(--dt-active-pill-bg)' : 'var(--dt-pill-subtle-bg)',
                border: rememberMe ? '1px solid var(--dt-active-pill-bg)' : '1px solid var(--dt-border-default)',
                color: 'var(--dt-active-pill-fg)',
                transition: 'background-color 140ms ease, border-color 140ms ease',
              }}
            >
              {rememberMe && <Check size={11} strokeWidth={3} />}
            </span>
            <span style={{ color: 'var(--dt-secondary)', fontSize: 12.5 }}>
              Remember me (30 days)
            </span>
          </label>

          <button
            type="button"
            onClick={() => {
              setForgotIdentifier(identifier);
              setForgotSubmitted(false);
              setForgotError('');
              setForgotModalOpen(true);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              fontSize: 12.5,
              fontWeight: 500,
              color: 'var(--dt-secondary)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color var(--dur-fast, 150ms) ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--dt-white)';
              e.currentTarget.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--dt-secondary)';
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            Forgot Password?
          </button>
        </div>

        <div style={{ marginTop: 2 }}>
          <DTButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            trailingIcon={<ArrowRight size={16} />}
          >
            Login
          </DTButton>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            margin: '4px 0',
          }}
        >
          <div style={{ flex: 1, height: 1, background: 'var(--dt-border-subtle)' }} />
          <span style={{ fontSize: 11.5, color: 'var(--dt-secondary)', fontWeight: 500 }}>
            OR
          </span>
          <div style={{ flex: 1, height: 1, background: 'var(--dt-border-subtle)' }} />
        </div>

        <p
          style={{
            margin: 0,
            textAlign: 'center',
            fontSize: 13.5,
            color: 'var(--dt-secondary)',
          }}
        >
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            style={{
              color: 'var(--dt-white)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Sign up
          </Link>
        </p>
      </form>

      {/* Forgot Password Modal */}
      <DTModal
        open={forgotModalOpen}
        onClose={() => setForgotModalOpen(false)}
        title="Reset your password"
        subtitle="Enter your email address or user ID to receive a password recovery link."
        maxWidth="460px"
      >
        {forgotSubmitted ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              textAlign: 'center',
              padding: '12px 0',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'var(--dt-green-bg)',
                border: '1px solid var(--dt-green-border)',
                color: 'var(--dt-green-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
              }}
            >
              <CheckCircle2 size={24} />
            </div>
            <div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                  marginBottom: 6,
                }}
              >
                Recovery Link Sent
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  color: 'var(--dt-secondary)',
                  lineHeight: 1.5,
                }}
              >
                If an account exists for{' '}
                <strong style={{ color: 'var(--dt-white)' }}>{forgotIdentifier}</strong>
                , you will receive password reset instructions shortly.
              </p>
            </div>
            <div style={{ marginTop: 8 }}>
              <DTButton
                variant="primary"
                size="md"
                fullWidth
                onClick={() => setForgotModalOpen(false)}
              >
                Back to Login
              </DTButton>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleForgotSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {forgotError && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--dt-radius-md)',
                  background: 'var(--dt-red-bg)',
                  border: '1px solid var(--dt-red-border)',
                  color: 'var(--dt-red-text)',
                  fontSize: 13,
                }}
              >
                {forgotError}
              </div>
            )}

            <DTInput
              label="Email ID or User ID"
              name="forgotIdentifier"
              type="text"
              placeholder="e.g. alex@example.com or alex"
              required
              autoFocus
              value={forgotIdentifier}
              onChange={(e) => {
                setForgotIdentifier(e.target.value);
                if (forgotError) setForgotError('');
              }}
              leadingIcon={<Mail size={16} />}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 8,
              }}
            >
              <DTButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForgotModalOpen(false)}
                disabled={forgotLoading}
              >
                Cancel
              </DTButton>
              <DTButton
                type="submit"
                variant="primary"
                size="sm"
                loading={forgotLoading}
              >
                Send Reset Link
              </DTButton>
            </div>
          </form>
        )}
      </DTModal>
    </AuthLayout>
  );
};
