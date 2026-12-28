import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  AtSign,
  Camera,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MoreVertical,
  Pencil,
  Save,
  Trash2,
  Unlink,
  User,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/feedback/ToastContext';
import { DTCard } from '../../components/ui/DTCard';
import { DTInput } from '../../components/ui/DTInput';
import { DTButton } from '../../components/ui/DTButton';
import { IconGitHub } from '../../components/ui/DTIcons';
import { authApi } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, updateUserProfile, refreshUser } = useAuth();
  const { showToast } = useToast();

  useDocumentTitle('Profile');

  const [name, setName] = useState(user?.name || user?.user_id || '');
  const [gituserName, setGituserName] = useState(
    user?.github?.gituser_name || ''
  );
  const [gitToken, setGitToken] = useState<string | null>(null);
  const [savedToken, setSavedToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [fetchingToken, setFetchingToken] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingGit, setTestingGit] = useState(false);
  const [connectingGit, setConnectingGit] = useState(false);
  const [disconnectingGit, setDisconnectingGit] = useState(false);
  const [gitMenuOpen, setGitMenuOpen] = useState(false);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string>(() => {
    if (!user?.user_id || typeof window === 'undefined') return '';
    try {
      return localStorage.getItem(`devtrace_github_verified_${user.user_id}`) || '';
    } catch {
      return '';
    }
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() =>
    user?.user_id && typeof window !== 'undefined'
      ? localStorage.getItem(`devtrace_avatar_${user.user_id}`)
      : null
  );

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const recordVerifiedTimestamp = (userId?: string) => {
    const nowStr = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    setLastVerifiedAt(nowStr);
    if (userId) {
      try {
        localStorage.setItem(`devtrace_github_verified_${userId}`, nowStr);
      } catch {
        // Ignore storage errors
      }
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name || user.user_id || '');
      setGituserName(user.github?.gituser_name || '');
      const savedAvatar = localStorage.getItem(`devtrace_avatar_${user.user_id}`);
      setAvatarUrl(savedAvatar);
      try {
        setLastVerifiedAt(
          localStorage.getItem(`devtrace_github_verified_${user.user_id}`) || ''
        );
      } catch {
        setLastVerifiedAt('');
      }
    } else {
      setSavedToken('');
      setGitToken(null);
      setShowToken(false);
      setLastVerifiedAt('');
    }
  }, [user]);

  useEffect(() => {
    if (!user?.github?.has_git_token) {
      setSavedToken('');
      setShowToken(false);
    }
  }, [user?.github?.has_git_token]);

  useEffect(() => {
    const closeGitMenu = () => setGitMenuOpen(false);
    window.addEventListener('click', closeGitMenu);
    return () => window.removeEventListener('click', closeGitMenu);
  }, []);

  const isConnected = Boolean(
    user?.github?.gituser_name && user?.github?.has_git_token
  );

  const isDirty =
    name.trim() !== (user?.name || user?.user_id || '').trim() ||
    gituserName.trim() !== (user?.github?.gituser_name || '').trim() ||
    (gitToken !== null && gitToken.trim() !== savedToken.trim());

  const avatarInitial = (name || user?.user_id || 'U').trim().charAt(0).toUpperCase();

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be JPG or PNG up to 2MB.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result && user) {
        localStorage.setItem(`devtrace_avatar_${user.user_id}`, result);
        setAvatarUrl(result);
        window.dispatchEvent(new Event('devtrace:avatar-updated'));
        showToast('Profile photo updated.', 'success');
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = () => {
    if (user?.user_id) {
      localStorage.removeItem(`devtrace_avatar_${user.user_id}`);
    }
    setAvatarUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    window.dispatchEvent(new Event('devtrace:avatar-updated'));
    showToast('Profile photo removed.', 'info');
  };

  const handleCancelEdit = () => {
    if (user) {
      setName(user.name || user.user_id || '');
      setGituserName(user.github?.gituser_name || '');
      setGitToken(null);
    }
    setSavedToken('');
    setIsEditing(false);
    setShowToken(false);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      showToast('Name is required.', 'error');
      return;
    }

    const tokenBeingUpdated = gitToken !== null;
    const trimmedToken = gitToken !== null ? gitToken.trim() : '';

    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        gituser_name: gituserName.trim(),
        git_token: tokenBeingUpdated ? trimmedToken : undefined,
      });
      setSavedToken('');
      setGitToken(null);
      setIsEditing(false);
      setShowToken(false);
      if (tokenBeingUpdated) {
        if (trimmedToken) {
          recordVerifiedTimestamp(user?.user_id);
        } else {
          setLastVerifiedAt('');
          if (user?.user_id) {
            try {
              localStorage.removeItem(`devtrace_github_verified_${user.user_id}`);
            } catch {
              // ignore
            }
          }
        }
      }
      showToast('Profile updated successfully.', 'success');
    } catch {
      showToast('Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStartEditing = () => {
    setIsEditing(true);
    setTimeout(() => {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    }, 20);
  };

  const handleTestGithubConnection = async () => {
    setTestingGit(true);
    try {
      const res = await authApi.verifyGithub();
      if (res.connected) {
        recordVerifiedTimestamp(user?.user_id);
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'info');
      }
    } catch {
      showToast('Failed to verify GitHub connection.', 'error');
    } finally {
      setTestingGit(false);
    }
  };

  const handleQuickConnectGithub = async () => {
    const tokenClean = (gitToken !== null ? gitToken : savedToken).trim();
    if (!tokenClean) {
      showToast('Please enter a GitHub Personal Access Token first.', 'error');
      return;
    }
    setConnectingGit(true);
    try {
      const res = await authApi.connectGithub({
        git_token: tokenClean,
        gituser_name: gituserName.trim() || undefined,
      });
      await refreshUser();
      setGituserName(res.user.github?.gituser_name || res.github?.gituser_name || '');
      setSavedToken('');
      setGitToken(null);
      setIsEditing(false);
      setShowToken(false);
      recordVerifiedTimestamp(res.user.user_id || user?.user_id);
      showToast(res.message || 'GitHub connected successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to connect GitHub with provided token.', 'error');
    } finally {
      setConnectingGit(false);
    }
  };

  const handleDisconnectGithub = async () => {
    setGitMenuOpen(false);
    setDisconnectingGit(true);
    try {
      await authApi.disconnectGithub();
      await refreshUser();
      setGituserName('');
      setSavedToken('');
      setGitToken(null);
      setShowToken(false);
      setIsEditing(false);
      setLastVerifiedAt('');
      if (user?.user_id) {
        try {
          localStorage.removeItem(`devtrace_github_verified_${user.user_id}`);
        } catch {
          // ignore
        }
      }
      showToast('GitHub credentials disconnected.', 'info');
    } catch {
      showToast('Failed to disconnect GitHub.', 'error');
    } finally {
      setDisconnectingGit(false);
    }
  };

  const copyValue = (val: string, label: string) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    showToast(`${label} copied to clipboard.`, 'info');
  };

  const fetchDecryptedGithubToken = async (): Promise<string> => {
    const res = await authApi.getGithubToken();
    if (res.decrypt_error) {
      showToast(
        'Saved GitHub token could not be decrypted. Please re-enter and save a new token.',
        'error'
      );
      return '';
    }
    return res.git_token || '';
  };

  const handleToggleShowToken = async () => {
    if (!showToken) {
      if (gitToken === null && !savedToken && user?.github?.has_git_token) {
        setFetchingToken(true);
        try {
          const decrypted = await fetchDecryptedGithubToken();
          if (decrypted) {
            setSavedToken(decrypted);
            setShowToken(true);
          }
        } catch {
          showToast('Failed to retrieve GitHub token.', 'error');
        } finally {
          setFetchingToken(false);
        }
        return;
      }
      setShowToken(true);
    } else {
      setShowToken(false);
      if (gitToken === null) {
        setSavedToken('');
      }
    }
  };

  const handleCopyToken = async () => {
    let tokenToCopy = gitToken !== null ? gitToken : savedToken;
    if (!tokenToCopy && user?.github?.has_git_token) {
      setFetchingToken(true);
      try {
        tokenToCopy = await fetchDecryptedGithubToken();
      } catch {
        showToast('Failed to retrieve GitHub token.', 'error');
        return;
      } finally {
        setFetchingToken(false);
      }
    }
    if (tokenToCopy && tokenToCopy.trim()) {
      navigator.clipboard.writeText(tokenToCopy.trim());
      showToast('GitHub Token copied to clipboard.', 'info');
    } else if (!user?.github?.has_git_token) {
      showToast('No GitHub Token to copy.', 'error');
    }
  };

  const activeTokenValue = gitToken !== null ? gitToken : savedToken;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%' }}>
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
            <h1 className="dt-page-heading">Profile</h1>
            <p className="dt-page-subtitle">
              Manage your personal information and connected accounts.
            </p>
          </div>

        {(isEditing || isDirty) && (
          <div className="dt-page-header-actions">
            <DTButton
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelEdit}
              disabled={saving}
            >
              Cancel
            </DTButton>
            <DTButton
              type="button"
              variant="primary"
              size="sm"
              loading={saving}
              icon={<Save size={13.5} />}
              onClick={() => handleSave()}
            >
              Save Changes
            </DTButton>
          </div>
        )}
      </div>
      </div>

      {/* SIDE-BY-SIDE 2-COLUMN PROFILE & GITHUB CARDS */}
      <form
        onSubmit={handleSave}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: 18,
          alignItems: 'stretch',
          width: '100%',
        }}
      >
        {/* LEFT CARD: PERSONAL INFORMATION */}
        <DTCard
          padding="20px 22px"
          style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
          title="Personal Information"
          subtitle="This information is used to identify your account."
          icon={<User size={17} />}
          actions={
            !isEditing && !isDirty ? (
              <DTButton
                type="button"
                variant="outline"
                size="sm"
                icon={<Pencil size={13.5} />}
                onClick={handleStartEditing}
              >
                Edit Profile
              </DTButton>
            ) : undefined
          }
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              flexWrap: 'wrap',
              paddingTop: 4,
              flex: 1,
            }}
          >
            {/* Left Avatar Column */}
            <div
              style={{
                width: 148,
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 16px 8px 0',
                borderRight: '1px solid var(--dt-border-subtle)',
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: '50%',
                  background: 'var(--soodoh-elevated-10)',
                  border: '1px solid var(--dt-border-default)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 26,
                  fontWeight: 700,
                  color: 'var(--dt-white)',
                  overflow: 'hidden',
                  userSelect: 'none',
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name || 'Profile avatar'}
                    width={78}
                    height={78}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  avatarInitial
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />

              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  width: '100%',
                }}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="dt-btn dt-btn-outline"
                  style={{
                    height: 29,
                    padding: '0 10px',
                    fontSize: 11.5,
                    gap: 6,
                    width: '100%',
                    maxWidth: 124,
                  }}
                  title={avatarUrl ? 'Change profile photo' : 'Upload profile photo'}
                >
                  <Camera size={12.5} />
                  <span>{avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    className="dt-btn dt-btn-danger"
                    style={{
                      height: 27,
                      padding: '0 10px',
                      fontSize: 11.5,
                      gap: 5,
                      width: '100%',
                      maxWidth: 124,
                    }}
                    title="Delete profile photo"
                  >
                    <Trash2 size={12} />
                    <span>Delete Photo</span>
                  </button>
                )}
              </div>

              <span
                style={{
                  marginTop: 5,
                  fontSize: 10.5,
                  color: 'var(--dt-muted)',
                }}
              >
                JPG, PNG up to 2MB
              </span>
            </div>

            {/* Right Stacked Fields Column (Name, User ID, Email ID) */}
            <div
              style={{
                flex: 1,
                minWidth: 220,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <DTInput
                ref={nameInputRef}
                label="Name"
                name="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!isEditing) setIsEditing(true);
                }}
                placeholder="Enter your full name"
                leadingIcon={<User size={14} />}
                style={
                  isEditing
                    ? { outline: '1.5px solid var(--dt-blue-base)', borderRadius: 8 }
                    : undefined
                }
              />

              <DTInput
                label="User ID"
                value={user?.user_id || ''}
                readOnly
                helperText="This is your unique user ID in DevTrace."
                leadingIcon={<AtSign size={14} />}
                trailingElement={
                  <button
                    type="button"
                    onClick={() => copyValue(user?.user_id || '', 'User ID')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--dt-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      padding: 2,
                    }}
                    aria-label="Copy User ID"
                  >
                    <Copy size={13.5} />
                  </button>
                }
              />

              <DTInput
                label="Email ID"
                value={user?.email_id || ''}
                readOnly
                helperText="This is the email associated with your account."
                leadingIcon={<Mail size={14} />}
                trailingElement={
                  <button
                    type="button"
                    onClick={() => copyValue(user?.email_id || '', 'Email ID')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--dt-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      padding: 2,
                    }}
                    aria-label="Copy Email ID"
                  >
                    <Copy size={13.5} />
                  </button>
                }
              />
            </div>
          </div>

          {/* Inline Card Footer for Save / Cancel when Editing */}
          {(isEditing || isDirty) && (
            <div
              style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid var(--dt-border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <DTButton
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancel
              </DTButton>
              <DTButton
                type="submit"
                variant="primary"
                size="sm"
                loading={saving}
                icon={<Save size={13.5} />}
              >
                Save Profile
              </DTButton>
            </div>
          )}
        </DTCard>

        {/* RIGHT CARD: GITHUB INTEGRATION */}
        <DTCard
          padding="20px 22px"
          style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
          title="GitHub Integration"
          subtitle="Connect your GitHub account to sync repositories and track development activity."
          icon={<IconGitHub size={18} />}
          actions={
            <DTButton
              type="button"
              variant="outline"
              size="sm"
              loading={testingGit}
              onClick={handleTestGithubConnection}
            >
              Test Connection
            </DTButton>
          }
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              paddingTop: 4,
              flex: 1,
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <DTInput
                label="GitHub Username"
                name="gituser_name"
                value={gituserName}
                onChange={(e) => {
                  setGituserName(e.target.value);
                  if (!isEditing) setIsEditing(true);
                }}
                placeholder="Enter GitHub username"
                helperText="Your GitHub username to link repositories."
                leadingIcon={<User size={14} />}
                trailingElement={
                  <button
                    type="button"
                    onClick={() => copyValue(gituserName, 'GitHub Username')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--dt-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      padding: 2,
                    }}
                    aria-label="Copy GitHub Username"
                  >
                    <Copy size={13.5} />
                  </button>
                }
              />

              {/* Custom GitHub Token Input with Show + Copy trailing controls */}
              <div className="dt-field-group">
                <div className="dt-field-label">
                  <label htmlFor="github-token-input">GitHub Token</label>
                </div>
                <div className="dt-input-wrapper">
                  <span className="dt-input-leading" aria-hidden="true">
                    <KeyRound size={14} />
                  </span>
                  <input
                    id="github-token-input"
                    name="git_token"
                    type={showToken ? 'text' : 'password'}
                    value={activeTokenValue}
                    onChange={(e) => {
                      setGitToken(e.target.value);
                      if (!isEditing) setIsEditing(true);
                    }}
                    placeholder={
                      user?.github?.has_git_token && !showToken
                        ? '••••••••••••••••••••'
                        : 'Enter GitHub Personal Access Token'
                    }
                    autoComplete="off"
                    spellCheck={false}
                    className="dt-native-input"
                    style={{
                      letterSpacing: !showToken && activeTokenValue ? '0.14em' : 'normal',
                      fontFamily: !showToken && activeTokenValue ? 'monospace' : 'inherit',
                    }}
                  />
                  <div
                    className="dt-input-trailing"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <button
                      type="button"
                      onClick={handleToggleShowToken}
                      disabled={fetchingToken}
                      title={showToken ? 'Hide token' : 'Show token'}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: showToken ? 'var(--dt-white)' : 'var(--dt-secondary)',
                        cursor: fetchingToken ? 'wait' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 12,
                        fontWeight: 500,
                        padding: '3px 7px',
                        borderRadius: 4,
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--dt-white)';
                        e.currentTarget.style.backgroundColor = 'var(--dt-surface-2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = showToken ? 'var(--dt-white)' : 'var(--dt-secondary)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      aria-label={showToken ? 'Hide token' : 'Show token'}
                    >
                      {showToken ? <EyeOff size={14} /> : <Eye size={14} />}
                      <span>{showToken ? 'Hide' : 'Show'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyToken}
                      title="Copy GitHub Token"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--dt-secondary)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '4px 6px',
                        borderRadius: 4,
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--dt-white)';
                        e.currentTarget.style.backgroundColor = 'var(--dt-surface-2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--dt-secondary)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      aria-label="Copy GitHub Token"
                    >
                      <Copy size={13.5} />
                    </button>
                  </div>
                </div>
                <p className="dt-field-helper">
                  Used to access your GitHub repositories. Keep this token private.
                </p>
                {gitToken !== null && gitToken.trim().length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <DTButton
                      type="button"
                      variant="primary"
                      size="sm"
                      loading={connectingGit}
                      onClick={handleQuickConnectGithub}
                      icon={<Check size={14} />}
                    >
                      Connect & Validate Token
                    </DTButton>
                  </div>
                )}
              </div>
            </div>

            {/* Connection Status Banner with Pulsing Dot & Overflow Menu for Disconnect */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                padding: '11px 14px',
                borderRadius: 'var(--dt-radius-md)',
                border: '1px solid var(--dt-border-subtle)',
                background: 'var(--dt-bg-subtle)',
                marginTop: 4,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: isConnected ? 'var(--dt-green-bg)' : 'var(--dt-amber-bg)',
                    border: isConnected
                      ? '1px solid var(--dt-green-border)'
                      : '1px solid var(--dt-amber-border)',
                    color: isConnected ? 'var(--dt-green-text)' : 'var(--dt-amber-text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Check size={15} strokeWidth={2.6} />
                </div>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--dt-white)',
                    }}
                  >
                    {isConnected && (
                      <span
                        className="dt-pulse-indicator"
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: 'var(--dt-green-base)',
                        }}
                      />
                    )}
                    <span>{isConnected ? 'Connected to GitHub' : 'GitHub Not Connected'}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)', marginTop: 1 }}>
                    {isConnected
                      ? lastVerifiedAt
                        ? `Last verified on ${lastVerifiedAt}`
                        : 'Token encrypted and saved — click Test Connection to verify.'
                      : 'Enter your GitHub Username and Token above, then save.'}
                  </div>
                </div>
              </div>

              {/* Overflow menu on connection status banner for Disconnect */}
              <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="dt-overflow-trigger"
                  aria-label="GitHub connection actions"
                  aria-expanded={gitMenuOpen}
                  onClick={() => setGitMenuOpen((prev) => !prev)}
                >
                  <MoreVertical size={15} />
                </button>

                {gitMenuOpen && (
                  <div
                    className="dt-soodoh-dropdown-menu"
                    style={{
                      position: 'absolute',
                      right: 0,
                      bottom: 'calc(100% + 6px)',
                      minWidth: 180,
                      zIndex: 40,
                    }}
                  >
                    <button
                      type="button"
                      className="dt-soodoh-dropdown-option"
                      onClick={() => {
                        setGitMenuOpen(false);
                        handleTestGithubConnection();
                      }}
                    >
                      <span>Verify Connection</span>
                    </button>
                    <button
                      type="button"
                      className="dt-soodoh-dropdown-option"
                      disabled={disconnectingGit}
                      onClick={handleDisconnectGithub}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          color: 'var(--dt-red-text)',
                        }}
                      >
                        <Unlink size={13.5} />
                        <span>Disconnect GitHub</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DTCard>
      </form>
    </div>
  );
};
