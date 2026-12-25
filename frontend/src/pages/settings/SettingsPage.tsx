import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/feedback/ToastContext';
import { DTCard } from '../../components/ui/DTCard';
import { DTInput } from '../../components/ui/DTInput';
import { DTButton } from '../../components/ui/DTButton';
import { DTToggle } from '../../components/ui/DTToggle';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { ApiRequestError, authApi } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const sectionIconBadgeStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 9999,
  background: 'var(--dt-chip-bg)',
  boxShadow: 'var(--dt-chip-shadow)',
  border: 'none',
  color: 'var(--dt-white)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logoutUser } = useAuth();
  const { showToast } = useToast();

  useDocumentTitle('Settings');

  // Security password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Notification preferences state
  const [issueNotifications, setIssueNotifications] = useState(true);
  const [projectNotifications, setProjectNotifications] = useState(true);

  // Danger Zone delete confirmation state
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Copy indicator state
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    authApi
      .getSettings()
      .then((res) => {
        setIssueNotifications(Boolean(res.issue_notifications));
        setProjectNotifications(Boolean(res.project_notifications));
      })
      .catch(() => {
        // Fallback default toggles remain active
      });
  }, []);

  const copyValue = (val: string, label: string, fieldKey: string) => {
    navigator.clipboard.writeText(val);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 1800);
    showToast(`${label} copied to clipboard.`, 'info');
  };

  const handleLogout = async () => {
    await logoutUser();
    showToast('Logged out successfully.', 'info');
    navigate('/login');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!currentPassword.trim() || !newPassword.trim() || !confirmNewPassword.trim()) {
      setPasswordError('All password fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setPasswordError(err.message);
      } else {
        setPasswordError('Failed to update password.');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleNotification = async (
    key: 'issue_notifications' | 'project_notifications',
    checked: boolean
  ) => {
    const nextIssue = key === 'issue_notifications' ? checked : issueNotifications;
    const nextProject = key === 'project_notifications' ? checked : projectNotifications;
    setIssueNotifications(nextIssue);
    setProjectNotifications(nextProject);

    try {
      await authApi.updateSettings({
        issue_notifications: nextIssue,
        project_notifications: nextProject,
      });
      showToast('Notification preferences updated.', 'info');
    } catch {
      showToast('Failed to update notification preferences.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await authApi.deleteAccount();
      await logoutUser();
      showToast('Your account has been permanently deleted.', 'info');
      navigate('/login');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to delete account.', 'error');
      }
    } finally {
      setDeletingAccount(false);
      setDeleteAccountOpen(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%' }}>
      {/* Header: Settings with breadcrumb navigation */}
      <div className="dt-page-header-container">
        <button
          type="button"
          onClick={() => {
            const state = location.state as { from?: string } | null;
            if (
              state?.from &&
              state.from !== location.pathname + location.search &&
              state.from !== location.pathname
            ) {
              navigate(state.from);
            } else {
              navigate('/dashboard');
            }
          }}
          className="dt-back-nav-link"
        >
          <ArrowLeft size={13} />
          <span>
            {(location.state as { fromLabel?: string } | null)?.fromLabel
              ? `Back to ${(location.state as { fromLabel?: string }).fromLabel}`
              : 'Back to Dashboard'}
          </span>
        </button>

        <div className="dt-page-header">
          <div className="dt-page-header-title-group">
            <h1 className="dt-page-heading">Settings</h1>
            <p className="dt-page-subtitle">
              Manage your account and application settings.
            </p>
          </div>
        </div>
      </div>

      {/* 2-COLUMN SIDE-BY-SIDE: ACCOUNT (LEFT) & SECURITY (RIGHT) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))',
          gap: 20,
          alignItems: 'stretch',
          width: '100%',
        }}
      >
        {/* COLUMN 1: ACCOUNT CARD */}
        <div
          className="dt-card"
          style={{
            padding: '22px 24px',
            borderRadius: 'var(--dt-radius-lg, 12px)',
            border: '1px solid var(--dt-border-subtle)',
            background: 'var(--dt-bg-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
            height: '100%',
            boxSizing: 'border-box',
          }}
        >
          {/* Account Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={sectionIconBadgeStyle}>
                <User size={18} />
              </span>
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 16,
                    fontWeight: 600,
                    color: 'var(--dt-white)',
                  }}
                >
                  Account
                </h2>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    color: 'var(--dt-secondary)',
                    fontSize: 13,
                  }}
                >
                  View your account information and manage basic actions.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '7px 15px',
                borderRadius: 'var(--dt-radius-md, 8px)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                background: 'rgba(239, 68, 68, 0.05)',
                color: '#ef4444',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                e.currentTarget.style.borderColor = '#ef4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
              }}
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>
          </div>

          {/* Account Details: Stacked User ID & Email ID */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              flex: 1,
              justifyContent: 'center',
            }}
          >
            {/* User ID Box */}
            <div>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 550,
                  color: 'var(--dt-white)',
                  marginBottom: 6,
                }}
              >
                User ID
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 'var(--dt-radius-md, 8px)',
                  border: '1px solid var(--dt-border-default)',
                  background: 'var(--dt-bg-subtle, rgba(255, 255, 255, 0.02))',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    minWidth: 0,
                    overflow: 'hidden',
                  }}
                >
                  <span
                    style={{
                      color: 'var(--dt-secondary)',
                      fontSize: 13.5,
                      fontWeight: 600,
                      userSelect: 'none',
                    }}
                  >
                    @
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      color: 'var(--dt-white)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user?.user_id || 'developer'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(user?.user_id || '', 'User ID', 'user_id')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: copiedField === 'user_id' ? 'var(--dt-white)' : 'var(--dt-secondary)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'color 0.15s ease',
                    borderRadius: 4,
                  }}
                  onMouseEnter={(e) => {
                    if (copiedField !== 'user_id') e.currentTarget.style.color = 'var(--dt-white)';
                  }}
                  onMouseLeave={(e) => {
                    if (copiedField !== 'user_id')
                      e.currentTarget.style.color = 'var(--dt-secondary)';
                  }}
                  aria-label="Copy User ID"
                >
                  {copiedField === 'user_id' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <p style={{ margin: '6px 0 0 0', fontSize: 11.5, color: 'var(--dt-secondary)' }}>
                This is your unique user ID in DevTrace.
              </p>
            </div>

            {/* Email ID Box */}
            <div>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 550,
                  color: 'var(--dt-white)',
                  marginBottom: 6,
                }}
              >
                Email ID
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 'var(--dt-radius-md, 8px)',
                  border: '1px solid var(--dt-border-default)',
                  background: 'var(--dt-bg-subtle, rgba(255, 255, 255, 0.02))',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    minWidth: 0,
                    overflow: 'hidden',
                  }}
                >
                  <Mail
                    size={14}
                    style={{ color: 'var(--dt-secondary)', flexShrink: 0 }}
                  />
                  <span
                    style={{
                      fontSize: 13,
                      color: 'var(--dt-white)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user?.email_id || 'developer@devtrace.io'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(user?.email_id || '', 'Email ID', 'email_id')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: copiedField === 'email_id' ? 'var(--dt-white)' : 'var(--dt-secondary)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'color 0.15s ease',
                    borderRadius: 4,
                  }}
                  onMouseEnter={(e) => {
                    if (copiedField !== 'email_id') e.currentTarget.style.color = 'var(--dt-white)';
                  }}
                  onMouseLeave={(e) => {
                    if (copiedField !== 'email_id')
                      e.currentTarget.style.color = 'var(--dt-secondary)';
                  }}
                  aria-label="Copy Email ID"
                >
                  {copiedField === 'email_id' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <p style={{ margin: '6px 0 0 0', fontSize: 11.5, color: 'var(--dt-secondary)' }}>
                This is the email associated with your account.
              </p>
            </div>
          </div>
        </div>

        {/* COLUMN 2: SECURITY CARD */}
        <div
          className="dt-card"
          style={{
            padding: '22px 24px',
            borderRadius: 'var(--dt-radius-lg, 12px)',
            border: '1px solid var(--dt-border-subtle)',
            background: 'var(--dt-bg-card)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
            height: '100%',
            boxSizing: 'border-box',
          }}
        >
          {/* Security Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={sectionIconBadgeStyle}>
              <Lock size={17} />
            </span>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 16,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                }}
              >
                Security
              </h2>
              <p
                style={{
                  margin: '3px 0 0 0',
                  color: 'var(--dt-secondary)',
                  fontSize: 13,
                }}
              >
                Change your password to keep your account secure.
              </p>
            </div>
          </div>

          {/* Security Form */}
          <form
            onSubmit={handlePasswordChange}
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              flex: 1,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Row 1: Current Password */}
              <div>
                <DTInput
                  label="Current Password"
                  type="password"
                  name="current_password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  leadingIcon={<Lock size={14} />}
                />
              </div>

              {/* Row 2: New Password & Confirm New Password Side-by-Side */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 12,
                }}
              >
                <div>
                  <DTInput
                    label="New Password"
                    type="password"
                    name="new_password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    leadingIcon={<Lock size={14} />}
                  />
                </div>
                <div>
                  <DTInput
                    label="Confirm New Password"
                    type="password"
                    name="confirm_new_password"
                    placeholder="Confirm new password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    leadingIcon={<Lock size={14} />}
                  />
                </div>
              </div>

              {passwordError && (
                <div
                  style={{
                    color: '#ef4444',
                    fontSize: 11.5,
                    padding: '7px 11px',
                    borderRadius: 'var(--dt-radius-md, 8px)',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                  }}
                >
                  {passwordError}
                </div>
              )}
            </div>

            {/* Bottom Row: Requirements & Change Password Button */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 4,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3.5,
                  fontSize: 11,
                  color: 'var(--dt-secondary)',
                  lineHeight: 1.35,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 3.5,
                      height: 3.5,
                      borderRadius: '50%',
                      background: 'var(--dt-secondary)',
                      flexShrink: 0,
                    }}
                  />
                  <span>Use at least 8 characters</span>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 3.5,
                      height: 3.5,
                      borderRadius: '50%',
                      background: 'var(--dt-secondary)',
                      flexShrink: 0,
                    }}
                  />
                  <span>Include letters, numbers &amp; symbols</span>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 3.5,
                      height: 3.5,
                      borderRadius: '50%',
                      background: 'var(--dt-secondary)',
                      flexShrink: 0,
                    }}
                  />
                  <span>Avoid common passwords</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '8px 16px',
                  borderRadius: 'var(--dt-radius-md, 8px)',
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: savingPassword ? 'not-allowed' : 'pointer',
                  opacity: savingPassword ? 0.7 : 1,
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
                  transition: 'background-color 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  if (!savingPassword) e.currentTarget.style.background = '#1d4ed8';
                }}
                onMouseLeave={(e) => {
                  if (!savingPassword) e.currentTarget.style.background = '#2563eb';
                }}
              >
                <KeyRound size={13.5} />
                <span>{savingPassword ? 'Updating...' : 'Change Password'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* CARD 3: NOTIFICATIONS (Full Width, matching ref/Setting.jpeg) */}
      <div
        className="dt-card"
        style={{
          padding: '20px 24px',
          borderRadius: 'var(--dt-radius-lg, 12px)',
          border: '1px solid var(--dt-border-subtle)',
          background: 'var(--dt-bg-card)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={sectionIconBadgeStyle}>
            <Bell size={18} />
          </span>
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--dt-white)',
              }}
            >
              Notifications
            </h2>
            <p
              style={{
                margin: '3px 0 0 0',
                color: 'var(--dt-secondary)',
                fontSize: 13,
              }}
            >
              Control what notifications you receive from DevTrace.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderRadius: 'var(--dt-radius-md, 8px)',
              border: '1px solid var(--dt-border-subtle)',
              background: 'var(--dt-bg-subtle, rgba(255, 255, 255, 0.015))',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--dt-white)' }}>
                Issue Notifications
              </div>
              <div style={{ fontSize: 12, color: 'var(--dt-secondary)', marginTop: 2 }}>
                Get notified about new issues, comments, and updates.
              </div>
            </div>
            <DTToggle
              checked={issueNotifications}
              onChange={(checked) => handleToggleNotification('issue_notifications', checked)}
              aria-label="Issue Notifications"
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderRadius: 'var(--dt-radius-md, 8px)',
              border: '1px solid var(--dt-border-subtle)',
              background: 'var(--dt-bg-subtle, rgba(255, 255, 255, 0.015))',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--dt-white)' }}>
                Project Notifications
              </div>
              <div style={{ fontSize: 12, color: 'var(--dt-secondary)', marginTop: 2 }}>
                Get notified about project updates and important activities.
              </div>
            </div>
            <DTToggle
              checked={projectNotifications}
              onChange={(checked) => handleToggleNotification('project_notifications', checked)}
              aria-label="Project Notifications"
            />
          </div>
        </div>
      </div>

      {/* CARD 4: DANGER ZONE (Full Width, matching ref/Setting.jpeg) */}
      <div
        className="dt-card"
        style={{
          padding: '20px 24px',
          borderRadius: 'var(--dt-radius-lg, 12px)',
          border: '1px solid var(--dt-border-subtle)',
          background: 'var(--dt-bg-card)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={sectionIconBadgeStyle}>
            <Trash2 size={18} />
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600, color: 'var(--dt-white)' }}>
              Danger Zone
            </h2>
            <p style={{ margin: '3px 0 0 0', fontSize: 12.5, color: 'var(--dt-secondary)' }}>
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDeleteAccountOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 16px',
            borderRadius: 'var(--dt-radius-md)',
            border: '1px solid rgba(239, 68, 68, 0.45)',
            background: 'rgba(239, 68, 68, 0.05)',
            color: '#ef4444',
            fontSize: 12.5,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
            e.currentTarget.style.borderColor = '#ef4444';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
          }}
        >
          <Trash2 size={13.5} />
          <span>Delete Account</span>
        </button>
      </div>

      <ConfirmDialog
        open={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        onConfirm={handleDeleteAccount}
        loading={deletingAccount}
        title="Delete Account Permanently?"
        description={`Are you sure you want to permanently delete your DevTrace account (@${user?.user_id})? All owned projects, issues, and comments will be permanently erased. This action cannot be undone.`}
        confirmLabel="Delete Account"
      />
    </div>
  );
};
