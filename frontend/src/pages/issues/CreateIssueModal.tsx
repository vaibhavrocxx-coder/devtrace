import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CircleDot,
  FileText,
  Flag,
  FolderKanban,
  Layers,
} from 'lucide-react';
import { DTModal } from '../../components/ui/DTModal';
import { DTInput } from '../../components/ui/DTInput';
import { DTSelect } from '../../components/ui/DTSelect';
import { DTTextarea } from '../../components/ui/DTTextarea';
import { DTButton } from '../../components/ui/DTButton';
import { DTToggle } from '../../components/ui/DTToggle';
import {
  ApiRequestError,
  issuesApi,
  type IssueDetail,
  type IssueItem,
  type ProjectSummary,
} from '../../services/api';
import { useToast } from '../../components/feedback/ToastContext';

export interface CreateIssueModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (issue: IssueDetail) => void;
  projects?: ProjectSummary[];
  fixedProjectId?: string;
  fixedProjectName?: string;
  initialIssue?: IssueItem | IssueDetail | null;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const PRESET_ISSUE_TYPES = ['Task', 'Bug', 'Feature'];
const EMPTY_PROJECTS: ProjectSummary[] = [];

export const CreateIssueModal: React.FC<CreateIssueModalProps> = ({
  open,
  onClose,
  onSaved,
  projects = EMPTY_PROJECTS,
  fixedProjectId,
  fixedProjectName,
  initialIssue = null,
}) => {
  const { showToast } = useToast();
  const isEdit = Boolean(initialIssue);

  const [projectId, setProjectId] = useState(
    fixedProjectId || initialIssue?.project_id || (projects[0]?.project_id ?? '')
  );
  const [type, setType] = useState(() => {
    const initType = initialIssue?.type || 'Task';
    return PRESET_ISSUE_TYPES.includes(initType) ? initType : 'Other';
  });
  const [customType, setCustomType] = useState(() => {
    const initType = initialIssue?.type || '';
    if (!initType || PRESET_ISSUE_TYPES.includes(initType)) return '';
    return initType === 'Other' ? '' : initType;
  });
  const [title, setTitle] = useState(initialIssue?.title || '');
  const [description, setDescription] = useState(initialIssue?.description || '');
  const [priority, setPriority] = useState(initialIssue?.priority || 'Medium');
  const [status, setStatus] = useState(initialIssue?.status || 'Draft');
  const [entryDate, setEntryDate] = useState(initialIssue?.entry_date || todayIso());
  const [dueDate, setDueDate] = useState(initialIssue?.due_date || todayIso());
  const [notification, setNotification] = useState(
    initialIssue ? Boolean(initialIssue.notification) : true
  );

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const wasOpenRef = useRef(false);
  const initializedIssueIdRef = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      initializedIssueIdRef.current = null;
      return;
    }

    const currentIssueId = initialIssue?.issue_id ?? null;
    const justOpened = !wasOpenRef.current;
    const issueChanged = initializedIssueIdRef.current !== currentIssueId;

    if (!justOpened && !issueChanged) {
      if (!initialIssue && !projectId && (fixedProjectId || projects[0]?.project_id)) {
        setProjectId(fixedProjectId || (projects[0]?.project_id ?? ''));
      }
      return;
    }

    wasOpenRef.current = true;
    initializedIssueIdRef.current = currentIssueId;

    if (initialIssue) {
      setProjectId(initialIssue.project_id);
      if (PRESET_ISSUE_TYPES.includes(initialIssue.type)) {
        setType(initialIssue.type);
        setCustomType('');
      } else {
        setType('Other');
        setCustomType(initialIssue.type === 'Other' ? '' : initialIssue.type);
      }
      setTitle(initialIssue.title);
      setDescription(initialIssue.description);
      setPriority(initialIssue.priority);
      setStatus(initialIssue.status);
      setEntryDate(initialIssue.entry_date);
      setDueDate(initialIssue.due_date);
      setNotification(Boolean(initialIssue.notification));
    } else {
      setProjectId(fixedProjectId || (projects[0]?.project_id ?? ''));
      setType('Task');
      setCustomType('');
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setStatus('Draft');
      setEntryDate(todayIso());
      setDueDate(todayIso());
      setNotification(true);
    }
    setFieldErrors({});
  }, [open, initialIssue, fixedProjectId, projects, projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!isEdit && !projectId.trim()) {
      errs.project_id = 'Select a project for this issue.';
    }

    const resolvedType = isEdit
      ? (initialIssue?.type || type || 'Task')
      : (type === 'Other' ? (customType.trim() || 'Other') : type);

    if (!isEdit && type === 'Other' && !customType.trim()) {
      errs.custom_type = 'Please enter your custom issue type.';
    }

    if (!title.trim()) {
      errs.title = 'Issue title is required.';
    }
    if (!description.trim()) {
      errs.description = 'Issue description is required.';
    }
    if (!entryDate) {
      errs.entry_date = 'Entry date is required.';
    }
    if (!dueDate) {
      errs.due_date = 'Due date is required.';
    } else if (entryDate && dueDate < entryDate) {
      errs.due_date = 'Due date cannot be earlier than entry date.';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      let saved: IssueDetail;
      if (isEdit && initialIssue) {
        const targetType = initialIssue.type || resolvedType || 'Task';
        const targetPriority = initialIssue.priority || priority || 'Medium';
        const targetStatus = initialIssue.status || status || 'Draft';

        saved = await issuesApi.update(initialIssue.issue_id, {
          type: targetType,
          title: title.trim(),
          description: description.trim(),
          priority: targetPriority,
          status: targetStatus,
          entry_date: entryDate,
          due_date: dueDate,
          notification,
        });
        showToast(`Issue ${saved.issue_id} updated.`, 'success');
      } else {
        saved = await issuesApi.create({
          project_id: projectId,
          type: resolvedType,
          title: title.trim(),
          description: description.trim(),
          priority,
          status,
          entry_date: entryDate,
          due_date: dueDate,
          notification,
        });
        showToast(`Issue ${saved.issue_id} created.`, 'success');
      }
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        } else {
          showToast(err.message, 'error');
        }
      } else {
        showToast('Failed to save issue.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const typeSelectOptions = [
    { value: 'Task', label: 'Task' },
    { value: 'Bug', label: 'Bug' },
    { value: 'Feature', label: 'Feature' },
    { value: 'Other', label: 'Other / Custom' },
  ];

  return (
    <DTModal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Issue ${initialIssue?.issue_id}` : 'Create New Issue'}
      subtitle={
        isEdit
          ? 'Update work item details, status, and schedule.'
          : 'Add a new issue to keep your project on track.'
      }
      icon={<CircleDot size={18} />}
      maxWidth="540px"
      footer={
        <>
          <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
            * Required fields
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <DTButton variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Cancel
            </DTButton>
            <DTButton
              type="submit"
              form="issue-modal-form"
              variant="primary"
              size="sm"
              loading={submitting}
              trailingIcon={<ArrowRight size={14} />}
              onClick={(e) => {
                if (formRef.current) {
                  e.preventDefault();
                  formRef.current.requestSubmit();
                }
              }}
            >
              {isEdit ? 'Save Changes' : 'Create Issue'}
            </DTButton>
          </div>
        </>
      }
    >
      <form
        ref={formRef}
        id="issue-modal-form"
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <button type="submit" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
        <DTInput
          label="Title"
          name="title"
          placeholder="Enter issue title"
          required
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (fieldErrors.title) {
              setFieldErrors((prev) => ({ ...prev, title: '' }));
            }
          }}
          error={fieldErrors.title}
          leadingIcon={<FileText size={14} />}
        />

        <DTTextarea
          label="Description"
          name="description"
          placeholder="Describe the issue in detail..."
          required
          rows={3}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (fieldErrors.description) {
              setFieldErrors((prev) => ({ ...prev, description: '' }));
            }
          }}
          error={fieldErrors.description}
          leadingIcon={<FileText size={14} />}
        />

        {!isEdit && (
          <>
            {fixedProjectId && fixedProjectName ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
                  gap: 12,
                }}
              >
                <DTInput
                  label="Project"
                  value={`${fixedProjectName} (${fixedProjectId})`}
                  readOnly
                  leadingIcon={<FolderKanban size={14} />}
                />

                <DTSelect
                  label="Type"
                  required
                  value={type}
                  onChange={(val) => {
                    setType(val);
                    if (fieldErrors.custom_type) {
                      setFieldErrors((prev) => ({ ...prev, custom_type: '' }));
                    }
                  }}
                  options={typeSelectOptions}
                  leadingIcon={<Layers size={14} />}
                />
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
                  gap: 12,
                }}
              >
                <DTSelect
                  label="Project"
                  required
                  value={projectId}
                  onChange={(val) => {
                    setProjectId(val);
                    if (fieldErrors.project_id) {
                      setFieldErrors((prev) => ({ ...prev, project_id: '' }));
                    }
                  }}
                  options={[
                    ...(projects.length === 0
                      ? [{ value: '', label: 'No projects available', disabled: true }]
                      : projects.map((p) => ({
                          value: p.project_id,
                          label: `${p.project_name} (${p.project_id})`,
                        }))),
                  ]}
                  error={fieldErrors.project_id}
                  leadingIcon={<FolderKanban size={14} />}
                />

                <DTSelect
                  label="Type"
                  required
                  value={type}
                  onChange={(val) => {
                    setType(val);
                    if (fieldErrors.custom_type) {
                      setFieldErrors((prev) => ({ ...prev, custom_type: '' }));
                    }
                  }}
                  options={typeSelectOptions}
                  leadingIcon={<Layers size={14} />}
                />
              </div>
            )}

            {/* Animated Slide-Down Field for Custom "Other" Type (Section 17.2) */}
            <div className={`dt-other-type-field ${type === 'Other' ? 'visible' : ''}`}>
              {type === 'Other' && (
                <DTInput
                  label="Custom Type"
                  name="custom_type"
                  placeholder="Write custom type (e.g. Hotfix, Refactor, Docs)..."
                  required
                  value={customType}
                  onChange={(e) => {
                    setCustomType(e.target.value);
                    if (fieldErrors.custom_type) {
                      setFieldErrors((prev) => ({ ...prev, custom_type: '' }));
                    }
                  }}
                  error={fieldErrors.custom_type}
                  leadingIcon={<Layers size={14} />}
                />
              )}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
              }}
            >
              <DTSelect
                label="Priority"
                required
                value={priority}
                onChange={setPriority}
                options={[
                  { value: 'High', label: 'High' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Low', label: 'Low' },
                ]}
                leadingIcon={<Flag size={14} />}
              />

              <DTSelect
                label="Status"
                required
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'Draft', label: 'Draft' },
                  { value: 'In-progress', label: 'In-progress' },
                  { value: 'In-review', label: 'In-review' },
                  { value: 'Completed', label: 'Completed' },
                ]}
                leadingIcon={<CircleDot size={14} />}
              />
            </div>
          </>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
          }}
        >
          <DTInput
            label="Entry Date"
            name="entry_date"
            type="date"
            required
            value={entryDate}
            onChange={(e) => {
              setEntryDate(e.target.value);
              if (fieldErrors.entry_date) {
                setFieldErrors((prev) => ({ ...prev, entry_date: '' }));
              }
            }}
            error={fieldErrors.entry_date}
            leadingIcon={<Calendar size={14} />}
          />

          <DTInput
            label="Due Date"
            name="due_date"
            type="date"
            required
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
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 'var(--dt-radius-md)',
            border: '1px solid var(--dt-border-subtle)',
            background: 'var(--dt-bg-subtle)',
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dt-white)' }}>
              Notification
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)' }}>
              Enable notifications for this issue
            </div>
          </div>

          <DTToggle
            checked={notification}
            onChange={(checked) => setNotification(checked)}
            aria-label="Enable notifications for this issue"
          />
        </div>
      </form>
    </DTModal>
  );
};
