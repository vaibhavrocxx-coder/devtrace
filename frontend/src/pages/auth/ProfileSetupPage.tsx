import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Camera, KeyRound, Mail, Trash2, User } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { DTInput } from '../../components/ui/DTInput';
import { DTButton } from '../../components/ui/DTButton';
import { IconGitHub } from '../../components/ui/DTIcons';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/feedback/ToastContext';
import { ApiRequestError } from '../../services/api';

export const ProfileSetupPage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(user?.name || '');
  const [gituserName, setGituserName] = useState(user?.github?.gituser_name || '');
  const [gitToken, setGitToken] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() =>
    user?.user_id ? localStorage.getItem(`devtrace_avatar_${user.user_id}`) : null
  );
  const [loading, setLoading] = useState(false);
  const [nameError, setNameError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleNextStep = () => {
    if (!name.trim()) {
      setNameError('Name is required to complete your profile.');
      return;
    }
    setStep(2);
  };

  const saveProfileAndContinue = async (skipGithub = false) => {
    if (!name.trim()) {
      setNameError('Name is required to complete your profile.');
      setStep(1);
      return;
    }

    setLoading(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        gituser_name: skipGithub ? '' : gituserName.trim(),
        git_token: !skipGithub && gitToken.trim() ? gitToken.trim() : undefined,
      });
      showToast('Profile setup complete!', 'success');
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setNameError(err.message);
      } else {
        setNameError('Could not save profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      handleNextStep();
      return;
    }
    await saveProfileAndContinue(false);
  };

  return (
    <AuthLayout
      title="Profile Setup"
      subtitle="Complete your DevTrace developer profile to enter your workspace."
    >
      {/* 2-Step Wizard Progress Indicator (Section 15.2) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          marginBottom: 20,
        }}
        aria-label={`Step ${step} of 2`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: 'var(--dt-white)',
              color: 'var(--dt-black)',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            1
          </span>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--dt-white)' }}>
            Personal
          </span>
        </div>

        <div
          style={{
            width: 36,
            height: 2,
            background: step === 2 ? 'var(--dt-white)' : 'var(--dt-border-default)',
            transition: 'background-color 0.2s ease',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: step === 2 ? 'var(--dt-white)' : 'var(--dt-bg-subtle)',
              border: '1px solid var(--dt-border-default)',
              color: step === 2 ? 'var(--dt-black)' : 'var(--dt-secondary)',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            2
          </span>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: step === 2 ? 600 : 500,
              color: step === 2 ? 'var(--dt-white)' : 'var(--dt-secondary)',
            }}
          >
            GitHub
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        {step === 1 ? (
          <>
            {/* Optional Avatar Upload Row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '10px 14px',
                borderRadius: 'var(--dt-radius-md)',
                background: 'var(--dt-bg-subtle)',
                border: '1px solid var(--dt-border-subtle)',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--soodoh-elevated-10)',
                  border: '1px solid var(--dt-border-default)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  fontWeight: 700,
                  color: 'var(--dt-white)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar preview"
                    width={48}
                    height={48}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  (name || user?.user_id || 'U').trim().charAt(0).toUpperCase()
                )}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dt-white)' }}>
                  Profile Photo (Optional)
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)' }}>
                  JPG or PNG up to 2MB
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <DTButton
                  type="button"
                  variant="outline"
                  size="xs"
                  icon={<Camera size={12.5} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {avatarUrl ? 'Change' : 'Upload'}
                </DTButton>
                {avatarUrl && (
                  <DTButton
                    type="button"
                    variant="danger"
                    size="xs"
                    icon={<Trash2 size={12} />}
                    onClick={handleDeletePhoto}
                  >
                    Remove
                  </DTButton>
                )}
              </div>
            </div>

            <DTInput
              label="Name"
              name="name"
              placeholder="Enter your full name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              error={nameError}
              leadingIcon={<User size={16} />}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <DTInput
                label="User ID"
                value={user?.user_id || ''}
                readOnly
                helperText="Unique DevTrace ID"
              />
              <DTInput
                label="Email ID"
                value={user?.email_id || ''}
                readOnly
                leadingIcon={<Mail size={15} />}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              <DTButton
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                trailingIcon={<ArrowRight size={16} />}
                onClick={handleNextStep}
              >
                Continue
              </DTButton>
              <DTButton
                type="button"
                variant="ghost"
                size="sm"
                fullWidth
                loading={loading}
                onClick={() => saveProfileAndContinue(true)}
              >
                Complete Setup Now
              </DTButton>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <IconGitHub size={16} />
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--dt-white)' }}>
                GitHub Connection (Optional)
              </span>
            </div>

            <DTInput
              label="GitHub Username"
              name="gituser_name"
              placeholder="Enter GitHub username"
              value={gituserName}
              onChange={(e) => setGituserName(e.target.value)}
              leadingIcon={<User size={15} />}
            />

            <DTInput
              label="GitHub Token"
              name="git_token"
              type="password"
              placeholder="ghp_••••••••••••••••••••"
              value={gitToken}
              onChange={(e) => setGitToken(e.target.value)}
              helperText="Stored encrypted and masked. Can also be configured later in Profile."
              leadingIcon={<KeyRound size={15} />}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <DTButton
                  type="button"
                  variant="outline"
                  size="md"
                  icon={<ArrowLeft size={15} />}
                  onClick={() => setStep(1)}
                  disabled={loading}
                >
                  Back
                </DTButton>
                <DTButton
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  loading={loading}
                  trailingIcon={<ArrowRight size={16} />}
                >
                  Complete Setup
                </DTButton>
              </div>

              <div style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  className="dt-text-link"
                  onClick={() => saveProfileAndContinue(true)}
                  disabled={loading}
                >
                  <span>Skip for now →</span>
                </button>
              </div>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  );
};
