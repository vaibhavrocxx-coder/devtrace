import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Folder,
  FolderKanban,
  Search,
  Star,
  Tag,
} from 'lucide-react';
import { DTModal } from '../../components/ui/DTModal';
import { DTInput } from '../../components/ui/DTInput';
import { DTTextarea } from '../../components/ui/DTTextarea';
import { DTButton } from '../../components/ui/DTButton';
import { DTToggle } from '../../components/ui/DTToggle';
import { IconGitHub } from '../../components/ui/DTIcons';
import {
  ApiRequestError,
  projectsApi,
  type ProjectDetail,
} from '../../services/api';
import { useToast } from '../../components/feedback/ToastContext';

export interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project: ProjectDetail) => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const { showToast } = useToast();

  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [version, setVersion] = useState('');
  const [localPath, setLocalPath] = useState('');
  const [checkingLocal, setCheckingLocal] = useState(false);
  const [localStatusMsg, setLocalStatusMsg] = useState('');
  const [localVerified, setLocalVerified] = useState<boolean | null>(null);
  const [connectGithub, setConnectGithub] = useState(false);
  const [githubRepoName, setGithubRepoName] = useState('');

  const todayIso = () => new Date().toISOString().slice(0, 10);
  const [createdDate, setCreatedDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setProjectName('');
    setProjectDescription('');
    setVersion('');
    setLocalPath('');
    setLocalStatusMsg('');
    setLocalVerified(null);
    setConnectGithub(false);
    setGithubRepoName('');
    setCreatedDate(todayIso());
    setDueDate('');
    setFieldErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleDetectLocal = async () => {
    const cleaned = localPath.trim();
    if (!cleaned) {
      setFieldErrors((prev) => ({ ...prev, local_path: 'Local folder path is required.' }));
      return;
    }
    setCheckingLocal(true);
    setLocalStatusMsg('');
    setLocalVerified(null);
    setFieldErrors((prev) => ({ ...prev, local_path: '' }));
    try {
      const res = await projectsApi.detectLocal(cleaned);
      if (res.valid) {
        setLocalVerified(true);
        if (res.path) setLocalPath(res.path);
        const gitInfo = res.is_git_repo
          ? `Git repo detected (${res.branch || 'HEAD'}${res.commit_short_hash ? ` · ${res.commit_short_hash}` : ''})`
          : 'Folder verified (not a Git repo)';
        setLocalStatusMsg(gitInfo);
        if (res.detected_github_repo && !githubRepoName.trim()) {
          setGithubRepoName(res.detected_github_repo);
          setConnectGithub(true);
        }
      } else {
        setLocalVerified(false);
        setFieldErrors((prev) => ({
          ...prev,
          local_path: res.message || 'Folder does not exist on disk.',
        }));
      }
    } catch {
      setLocalVerified(false);
      setFieldErrors((prev) => ({
        ...prev,
        local_path: 'Could not verify folder path.',
      }));
    } finally {
      setCheckingLocal(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!projectName.trim()) {
      errs.project_name = 'Project name is required.';
    }
    if (!projectDescription.trim()) {
      errs.project_description = 'Project description is required.';
    }
    if (!localPath.trim()) {
      errs.local_path = 'Local folder path is required for the Files tab.';
    }
    if (connectGithub && !githubRepoName.trim()) {
      errs.github_repo_name = 'Enter a GitHub repository or turn off GitHub connection.';
    }
    if (dueDate && createdDate && dueDate < createdDate) {
      errs.due_date = 'Due date cannot be earlier than created date.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const created = await projectsApi.create({
        project_name: projectName.trim(),
        project_description: projectDescription.trim(),
        version: version.trim(),
        github_repo_name: connectGithub ? githubRepoName.trim() : '',
        local_path: localPath.trim(),
        created_at: createdDate,
        due_date: dueDate.trim() || undefined,
      });
      showToast(`Project ${created.project_id} created successfully.`, 'success');
      resetForm();
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        } else {
          showToast(err.message, 'error');
        }
      } else {
        showToast('Failed to create project.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DTModal
      open={open}
      onClose={handleClose}
      title="Create New Project"
      subtitle="Set up a new project to start tracking your work."
      icon={<FolderKanban size={18} />}
      maxWidth="550px"
      footer={
        <>
          <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
            * Required fields
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <DTButton variant="outline" size="sm" onClick={handleClose} disabled={submitting}>
              Cancel
            </DTButton>
            <DTButton
              type="submit"
              form="create-project-form"
              variant="primary"
              size="sm"
              loading={submitting}
              trailingIcon={<ArrowRight size={14} />}
            >
              Create Project
            </DTButton>
          </div>
        </>
      }
    >
      <form
        id="create-project-form"
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <DTInput
          label="Project Name"
          name="project_name"
          placeholder="Enter project name (e.g. Hotel Management System)"
          required
          value={projectName}
          onChange={(e) => {
            setProjectName(e.target.value);
            if (fieldErrors.project_name) {
              setFieldErrors((prev) => ({ ...prev, project_name: '' }));
            }
          }}
          error={fieldErrors.project_name}
          leadingIcon={<FolderKanban size={14} />}
        />

        <DTTextarea
          label="Project Description"
          name="project_description"
          placeholder="Describe your project in detail..."
          required
          autoResize
          minHeight={100}
          value={projectDescription}
          onChange={(e) => {
            setProjectDescription(e.target.value);
            if (fieldErrors.project_description) {
              setFieldErrors((prev) => ({ ...prev, project_description: '' }));
            }
          }}
          error={fieldErrors.project_description}
          leadingIcon={<FileText size={14} />}
          helperText="Supports multi-paragraph text. Press Enter to create new paragraphs."
        />

        {/* Mandatory Local Folder Path (Powers the always-on Files tab) */}
        <div
          style={{
            border: '1px solid var(--dt-border-subtle)',
            borderRadius: 'var(--dt-radius-md)',
            padding: '12px 14px',
            background: 'var(--dt-bg-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <DTInput
                label="Local Folder Path"
                name="local_path"
                placeholder="/home/dexy/Documents/VProjects/my-project"
                required
                value={localPath}
                onChange={(e) => {
                  setLocalPath(e.target.value);
                  setLocalVerified(null);
                  setLocalStatusMsg('');
                  if (fieldErrors.local_path) {
                    setFieldErrors((prev) => ({ ...prev, local_path: '' }));
                  }
                }}
                error={fieldErrors.local_path}
                leadingIcon={<Folder size={14} />}
                helperText="Required — powers the always-on read-only Files tab."
              />
            </div>
            <div style={{ paddingTop: 22 }}>
              <DTButton
                type="button"
                variant="secondary"
                size="sm"
                loading={checkingLocal}
                icon={<Search size={13.5} />}
                onClick={handleDetectLocal}
              >
                Verify
              </DTButton>
            </div>
          </div>

          {localVerified && localStatusMsg && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: '#22c55e',
              }}
            >
              <CheckCircle2 size={13} />
              <span>{localStatusMsg}</span>
            </div>
          )}
        </div>

        {/* Version + Dates */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
          }}
        >
          <DTInput
            label="Version"
            name="version"
            placeholder="Enter version (e.g. v1.0)"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            leadingIcon={<Tag size={14} />}
          />

          <DTInput
            label="Created Date"
            name="created_date"
            type="date"
            value={createdDate}
            onChange={(e) => setCreatedDate(e.target.value)}
            leadingIcon={<Calendar size={14} />}
          />
        </div>

        <DTInput
          label="Due Date (Optional)"
          name="due_date"
          type="date"
          placeholder="Select due date"
          value={dueDate}
          onChange={(e) => {
            setDueDate(e.target.value);
            if (fieldErrors.due_date) {
              setFieldErrors((prev) => ({ ...prev, due_date: '' }));
            }
          }}
          error={fieldErrors.due_date}
          leadingIcon={<Calendar size={14} />}
        />

        {/* Connect with GitHub Toggle (Optional) */}
        <div
          style={{
            border: '1px solid var(--dt-border-subtle)',
            borderRadius: 'var(--dt-radius-md)',
            padding: '12px 14px',
            background: 'var(--dt-bg-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9999,
                  background: 'var(--dt-chip-bg)',
                  boxShadow: 'var(--dt-chip-shadow)',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: connectGithub ? 'var(--dt-white)' : 'var(--dt-secondary)',
                }}
              >
                <IconGitHub size={16} />
              </span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dt-white)' }}>
                  Connect with GitHub (Optional)
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)', marginTop: 1 }}>
                  Link a GitHub repository, or keep this project strictly local.
                </div>
              </div>
            </div>

            <DTToggle
              checked={connectGithub}
              onChange={(checked) => {
                setConnectGithub(checked);
                if (!checked && fieldErrors.github_repo_name) {
                  setFieldErrors((prev) => ({ ...prev, github_repo_name: '' }));
                }
              }}
              aria-label="Connect with GitHub"
            />
          </div>

          {connectGithub && (
            <div
              style={{
                borderTop: '1px solid var(--dt-border-subtle)',
                paddingTop: 12,
              }}
            >
              <DTInput
                label="GitHub Repository"
                name="github_repo_name"
                placeholder="e.g. owner/repo or https://github.com/owner/repo"
                required
                value={githubRepoName}
                onChange={(e) => {
                  setGithubRepoName(e.target.value);
                  if (fieldErrors.github_repo_name) {
                    setFieldErrors((prev) => ({ ...prev, github_repo_name: '' }));
                  }
                }}
                error={fieldErrors.github_repo_name}
                leadingIcon={<IconGitHub size={14} />}
              />
            </div>
          )}
        </div>

      </form>
    </DTModal>
  );
};
