import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { DTInput } from '../../components/ui/DTInput';
import { DTButton } from '../../components/ui/DTButton';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/feedback/ToastContext';
import { ApiRequestError } from '../../services/api';

export const RegisterPage: React.FC = () => {
  const { registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [userId, setUserId] = useState('');
  const [emailId, setEmailId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateClient = (): boolean => {
    const errs: Record<string, string> = {};
    if (!userId.trim()) {
      errs.user_id = 'Username is required.';
    } else if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(userId.trim())) {
      errs.user_id =
        'Username must be 3–32 characters (letters, numbers, underscores, dots, or hyphens).';
    }

    if (!emailId.trim()) {
      errs.email_id = 'Email ID is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailId.trim())) {
      errs.email_id = 'Enter a valid email address.';
    }

    if (!password) {
      errs.password = 'Password is required.';
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    if (!validateClient()) return;

    setLoading(true);
    try {
      await registerUser(userId.trim(), emailId.trim(), password);
      showToast('Account created. Complete your profile setup.', 'success');
      navigate('/profile-setup');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        } else {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Unable to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join DevTrace and start building better."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        {generalError && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--dt-radius-md)',
              border: '1px solid var(--dt-red-border)',
              background: 'var(--dt-red-bg)',
              color: 'var(--dt-red-text)',
              fontSize: 13,
            }}
          >
            {generalError}
          </div>
        )}

        <DTInput
          label="Username"
          name="user_id"
          placeholder="Enter username"
          autoComplete="username"
          required
          value={userId}
          onChange={(e) => {
            setUserId(e.target.value);
            if (fieldErrors.user_id) {
              setFieldErrors((prev) => ({ ...prev, user_id: '' }));
            }
          }}
          error={fieldErrors.user_id}
          leadingIcon={<User size={16} />}
        />

        <DTInput
          label="Email ID"
          name="email_id"
          type="email"
          placeholder="Enter your email ID"
          autoComplete="email"
          required
          value={emailId}
          onChange={(e) => {
            setEmailId(e.target.value);
            if (fieldErrors.email_id) {
              setFieldErrors((prev) => ({ ...prev, email_id: '' }));
            }
          }}
          error={fieldErrors.email_id}
          leadingIcon={<Mail size={16} />}
        />

        <DTInput
          label="Password"
          name="password"
          type="password"
          placeholder="Enter password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: '' }));
            }
          }}
          error={fieldErrors.password}
          helperText="Use at least 8 characters"
          leadingIcon={<Lock size={16} />}
        />

        <div style={{ marginTop: 4 }}>
          <DTButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            trailingIcon={<ArrowRight size={16} />}
          >
            Create Account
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
          Already have an account?{' '}
          <Link
            to="/login"
            style={{
              color: 'var(--dt-white)',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
