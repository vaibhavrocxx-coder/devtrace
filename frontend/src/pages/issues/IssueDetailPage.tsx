import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowRightCircle,
  Bell,
  Bug,
  Calendar,
  Check,
  Circle,
  CircleDot,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Flag,
  Folder,
  Image as ImageIcon,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import { DTModal } from '../../components/ui/DTModal';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { ErrorState, LoadingState } from '../../components/feedback/StateViews';
import { useToast } from '../../components/feedback/ToastContext';
import { useAuth } from '../../features/auth/AuthContext';
import {
  ApiRequestError,
  issuesApi,
  projectsApi,
  type CommentItem,
  type IssueDetail,
} from '../../services/api';
import { CreateIssueModal } from './CreateIssueModal';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { registerCacheClearer } from '../../utils/cacheRegistry';

export interface AttachmentItem {
  id: string;
  name: string;
  sizeLabel: string;
  dateLabel: string;
  kind: 'image' | 'file';
  mimeType: string;
  dataUrl?: string;
  textContent?: string;
}

function getAttachmentStorageKey(issueId: string): string {
  return `devtrace_issue_attachments_${issueId}`;
}

function formatIssueDate(isoString?: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

function formatCommentTimestamp(dateStr?: string, fallbackEntryDate?: string): string {
  if (dateStr) {
    if (dateStr.includes(':') || dateStr.toLowerCase().includes('am') || dateStr.toLowerCase().includes('pm')) {
      return dateStr;
    }
    return formatIssueDate(dateStr);
  }
  if (fallbackEntryDate) {
    return formatIssueDate(fallbackEntryDate);
  }
  return '—';
}

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function hydrateAttachments(items: AttachmentItem[]): AttachmentItem[] {
  return items;
}

const ALL_STATUSES: Array<'Draft' | 'In-progress' | 'In-review' | 'Completed'> = [
  'Draft',
  'In-progress',
  'In-review',
  'Completed',
];

const ALL_TYPES: Array<'Task' | 'Bug' | 'Feature' | 'Other'> = [
  'Task',
  'Bug',
  'Feature',
  'Other',
];

const ALL_PRIORITIES: Array<'High' | 'Medium' | 'Low'> = [
  'High',
  'Medium',
  'Low',
];

const sectionIconBadgeStyle: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 9999,
  border: 'none',
  background: 'var(--dt-chip-bg)',
  boxShadow: 'var(--dt-chip-shadow)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--dt-white)',
  flexShrink: 0,
};

const issueMemoryCache = new Map<
  string,
  { issue: IssueDetail; timestamp: number }
>();

export function clearIssueDetailCache(): void {
  issueMemoryCache.clear();
}
registerCacheClearer(clearIssueDetailCache);

export const IssueDetailPage: React.FC = () => {
  const { issueId } = useParams<{ issueId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as {
    from?: string;
    fromLabel?: string;
    origin?: string;
    originLabel?: string;
  } | null;
  const { showToast } = useToast();
  const { user } = useAuth();

  const handleBack = () => {
    if (
      navState?.from &&
      navState.from !== location.pathname + location.search &&
      navState.from !== location.pathname
    ) {
      navigate(navState.from, {
        state: navState.origin
          ? { from: navState.origin, fromLabel: navState.originLabel }
          : undefined,
      });
    } else {
      navigate('/issues');
    }
  };

  const backLabel = navState?.fromLabel
    ? (navState.fromLabel.startsWith('Back to') ? navState.fromLabel : `Back to ${navState.fromLabel}`)
    : 'Back to Issues';

  const initialCached = issueId ? issueMemoryCache.get(issueId) : undefined;
  const [issue, setIssue] = useState<IssueDetail | null>(() => initialCached?.issue || null);
  const [loading, setLoading] = useState(!initialCached);
  const [error, setError] = useState('');

  useDocumentTitle(issue ? `${issue.title} — Issue Details` : 'Issue Details');

  // Attachments state
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<AttachmentItem | null>(null);

  // Persisted Activity Log (comments, attachments, status/priority/type/due/edit)
  type ActivityEventEntry = {
    id: string;
    kind:
      | 'comment_add'
      | 'comment_edit'
      | 'comment_delete'
      | 'attachment_add'
      | 'attachment_delete'
      | 'status_change'
      | 'priority_change'
      | 'type_change'
      | 'due_change'
      | 'issue_edit';
    title: string;
    subtitle: string;
    timestamp: string;
    refId?: string;
  };
  const [activityLog, setActivityLog] = useState<ActivityEventEntry[]>([]);

  const getActivityStorageKey = (id: string) => `devtrace_issue_activity_${id}`;

  const formatActivityNow = () => {
    const now = new Date();
    const datePart = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${datePart}, ${timePart}`;
  };

  const pushActivityEvent = (
    targetIssueId: string,
    kind: ActivityEventEntry['kind'],
    title: string,
    subtitle: string,
    refId?: string
  ) => {
    const entry: ActivityEventEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      title,
      subtitle,
      timestamp: formatActivityNow(),
      ...(refId ? { refId } : {}),
    };
    setActivityLog((prev) => {
      const next = [...prev, entry].slice(-30);
      try {
        localStorage.setItem(getActivityStorageKey(targetIssueId), JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  };
  const [imageZoom, setImageZoom] = useState<number>(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status, Priority, Type dropdowns in Issue Information
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [priorityMenuOpen, setPriorityMenuOpen] = useState(false);
  const priorityMenuRef = useRef<HTMLDivElement>(null);
  const [updatingPriority, setUpdatingPriority] = useState(false);

  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const typeMenuRef = useRef<HTMLDivElement>(null);
  const [updatingType, setUpdatingType] = useState(false);

  // Top header more menu
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Comments state
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [activeCommentMenuId, setActiveCommentMenuId] = useState<number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  // Edit / Delete Issue modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteIssueOpen, setDeleteIssueOpen] = useState(false);
  const [deletingIssue, setDeletingIssue] = useState(false);

  const persistAttachments = useCallback((targetIssueId: string, nextItems: AttachmentItem[]) => {
    setAttachments(nextItems);
    try {
      localStorage.setItem(getAttachmentStorageKey(targetIssueId), JSON.stringify(nextItems));
    } catch {
      // Ignore quota errors
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target as Node)) {
        setTypeMenuOpen(false);
      }
      if (priorityMenuRef.current && !priorityMenuRef.current.contains(e.target as Node)) {
        setPriorityMenuOpen(false);
      }
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
      if (!target?.closest('.dt-soodoh-dropdown-menu') && !target?.closest('[data-menu-trigger="comment"]')) {
        setActiveCommentMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadIssue = useCallback(
    async (silent = false) => {
      if (!issueId) return;
      if (!silent && !issueMemoryCache.has(issueId)) {
        setLoading(true);
      }
      setError('');
      try {
        const detail = await issuesApi.getDetail(issueId);
        setIssue(detail);
        let loadedAttachments: AttachmentItem[] = [];
        try {
          const rawStored = localStorage.getItem(getAttachmentStorageKey(detail.issue_id));
          if (rawStored) {
            const parsed = JSON.parse(rawStored);
            if (Array.isArray(parsed) && parsed.length > 0) {
              loadedAttachments = hydrateAttachments(parsed);
            }
          }
        } catch {
          loadedAttachments = [];
        }
        setAttachments(loadedAttachments);

        try {
          const rawAct = localStorage.getItem(getActivityStorageKey(detail.issue_id));
          const parsedAct = rawAct ? JSON.parse(rawAct) : [];
          setActivityLog(Array.isArray(parsedAct) ? parsedAct : []);
        } catch {
          setActivityLog([]);
        }

        issueMemoryCache.set(issueId, {
          issue: detail,
          timestamp: Date.now(),
        });
      } catch (err) {
        if (err instanceof ApiRequestError) {
          setError(err.message);
        } else {
          setError('Failed to load issue details.');
        }
      } finally {
        setLoading(false);
      }
    },
    [issueId]
  );

  useEffect(() => {
    if (!issueId) return;
    const cached = issueMemoryCache.get(issueId);
    if (cached) {
      setIssue(cached.issue);
      setLoading(false);
    }
    loadIssue(Boolean(cached));
  }, [issueId, loadIssue]);

  const handleQuickStatusChange = async (newStatus: string) => {
    if (!issue || issue.status === newStatus) {
      setStatusMenuOpen(false);
      return;
    }
    setUpdatingStatus(true);
    setStatusMenuOpen(false);
    try {
      const updated = await issuesApi.update(issue.issue_id, {
        type: issue.type,
        title: issue.title,
        description: issue.description,
        priority: issue.priority,
        status: newStatus,
        entry_date: issue.entry_date,
        due_date: issue.due_date,
        notification: issue.notification,
      });
      setIssue(updated);
      pushActivityEvent(
        issue.issue_id,
        'status_change',
        'Status changed',
        `${issue.status} → ${newStatus}`
      );
      showToast(`Issue status updated to ${newStatus}.`, 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update status.', 'error');
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleQuickPriorityChange = async (newPriority: string) => {
    if (!issue || issue.priority === newPriority) {
      setPriorityMenuOpen(false);
      return;
    }
    setUpdatingPriority(true);
    setPriorityMenuOpen(false);
    try {
      const updated = await issuesApi.update(issue.issue_id, {
        type: issue.type,
        title: issue.title,
        description: issue.description,
        priority: newPriority,
        status: issue.status,
        entry_date: issue.entry_date,
        due_date: issue.due_date,
        notification: issue.notification,
      });
      setIssue(updated);
      pushActivityEvent(
        issue.issue_id,
        'priority_change',
        'Priority changed',
        `${issue.priority} → ${newPriority}`
      );
      showToast(`Issue priority updated to ${newPriority}.`, 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update priority.', 'error');
      }
    } finally {
      setUpdatingPriority(false);
    }
  };

  const handleQuickTypeChange = async (newType: string) => {
    if (!issue || issue.type === newType) {
      setTypeMenuOpen(false);
      return;
    }
    setUpdatingType(true);
    setTypeMenuOpen(false);
    try {
      const updated = await issuesApi.update(issue.issue_id, {
        type: newType,
        title: issue.title,
        description: issue.description,
        priority: issue.priority,
        status: issue.status,
        entry_date: issue.entry_date,
        due_date: issue.due_date,
        notification: issue.notification,
      });
      setIssue(updated);
      pushActivityEvent(
        issue.issue_id,
        'type_change',
        'Type changed',
        `${issue.type} → ${newType}`
      );
      showToast(`Issue type updated to ${newType}.`, 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update type.', 'error');
      }
    } finally {
      setUpdatingType(false);
    }
  };

  const handleToggleNotification = async (val: boolean) => {
    if (!issue) return;
    try {
      const updated = await issuesApi.update(issue.issue_id, {
        type: issue.type,
        title: issue.title,
        description: issue.description,
        priority: issue.priority,
        status: issue.status,
        entry_date: issue.entry_date,
        due_date: issue.due_date,
        notification: val,
      });
      setIssue(updated);
      showToast(`Notification ${val ? 'enabled' : 'disabled'}.`, 'success');
    } catch {
      showToast('Failed to update notification.', 'error');
    }
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          resolve(URL.createObjectURL(file));
        }
      };
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });

  const readFileAsText = (file: File): Promise<string | undefined> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : undefined);
      };
      reader.onerror = () => resolve(undefined);
      reader.readAsText(file);
    });

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !issue) return;
    const files = Array.from(fileList);
    e.target.value = '';

    const todayLabel = formatIssueDate(new Date().toISOString().slice(0, 10));
    const uploadedItems: AttachmentItem[] = await Promise.all(
      files.map(async (file, idx) => {
        const isImage =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/i.test(file.name);
        const isTextLike =
          !isImage &&
          (file.type.startsWith('text/') ||
            /\.(txt|log|md|json|csv|xml|ya?ml|js|jsx|ts|tsx|py|html|css|sh|sql|ini|conf|env)$/i.test(
              file.name
            ));

        const [dataUrl, textContent] = await Promise.all([
          readFileAsDataUrl(file),
          isTextLike ? readFileAsText(file) : Promise.resolve(undefined),
        ]);

        return {
          id: `att-${Date.now()}-${idx}`,
          name: file.name,
          sizeLabel: formatAttachmentSize(file.size),
          dateLabel: todayLabel,
          kind: isImage ? 'image' : 'file',
          mimeType: file.type || (isImage ? 'image/png' : 'application/octet-stream'),
          dataUrl,
          textContent,
        };
      })
    );

    setAttachments((prev) => {
      const next = [...prev, ...uploadedItems];
      try {
        localStorage.setItem(getAttachmentStorageKey(issue.issue_id), JSON.stringify(next));
      } catch {
        // Ignore quota
      }
      return next;
    });

    uploadedItems.forEach((item) => {
      pushActivityEvent(
        issue.issue_id,
        'attachment_add',
        'Attachment added',
        `${creatorName} attached ${item.name} (${item.sizeLabel}).`,
        `attachment-${item.id}`
      );
    });

    showToast(
      uploadedItems.length === 1
        ? `Uploaded "${uploadedItems[0].name}".`
        : `Uploaded ${uploadedItems.length} files.`,
      'success'
    );
  };

  const handleOpenAttachmentPreview = (att: AttachmentItem) => {
    setImageZoom(1);
    setPreviewAttachment(att);
  };

  const handleDeleteAttachment = (attId: string) => {
    if (!issue) return;
    const target = attachments.find((a) => a.id === attId);
    const next = attachments.filter((a) => a.id !== attId);
    persistAttachments(issue.issue_id, next);
    if (previewAttachment?.id === attId) {
      setPreviewAttachment(null);
    }
    if (target) {
      pushActivityEvent(
        issue.issue_id,
        'attachment_delete',
        'Attachment removed',
        `${creatorName} removed ${target.name}.`
      );
      showToast(`Deleted attachment "${target.name}".`, 'info');
    }
  };

  const handleDownloadAttachment = (att: AttachmentItem) => {
    if (!att.dataUrl) {
      showToast('File content is not available for download.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = att.dataUrl;
    link.download = att.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue || !newComment.trim()) return;
    setPostingComment(true);
    try {
      const created = await issuesApi.addComment(issue.issue_id, newComment.trim());
      setIssue((prev) => (prev ? { ...prev, comments: [...prev.comments, created] } : prev));
      pushActivityEvent(
        issue.issue_id,
        'comment_add',
        'Comment added',
        `${creatorName} added a comment.`,
        `comment-${created.comment_id}`
      );
      setNewComment('');
      showToast('Comment added.', 'success');
      loadIssue(true);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to add comment.', 'error');
      }
    } finally {
      setPostingComment(false);
    }
  };

  const handleStartEditComment = (comment: CommentItem) => {
    setEditingCommentId(comment.comment_id);
    setEditingCommentText(comment.content);
    setActiveCommentMenuId(null);
  };

  const handleSaveCommentEdit = async (commentId: number) => {
    if (!issue || !editingCommentText.trim()) return;
    setSavingComment(true);
    try {
      const updated = await issuesApi.updateComment(
        issue.issue_id,
        commentId,
        editingCommentText.trim()
      );
      setIssue((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          comments: prev.comments.map((c) =>
            c.comment_id === commentId ? { ...c, content: updated.content } : c
          ),
        };
      });
      setEditingCommentId(null);
      setEditingCommentText('');
      pushActivityEvent(
        issue.issue_id,
        'comment_edit',
        'Comment edited',
        `${creatorName} edited a comment.`
      );
      showToast('Comment updated.', 'success');
      loadIssue(true);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update comment.', 'error');
      }
    } finally {
      setSavingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!issue) return;
    try {
      setIssue((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.filter((c) => c.comment_id !== commentId),
            }
          : prev
      );
      await issuesApi.deleteComment(issue.issue_id, commentId);
      pushActivityEvent(
        issue.issue_id,
        'comment_delete',
        'Comment removed',
        `${creatorName} removed a comment.`
      );
      showToast('Comment deleted.', 'info');
      loadIssue(true);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to delete comment.', 'error');
      }
      loadIssue(true);
    }
  };

  const handleDeleteIssue = async () => {
    if (!issue) return;
    setDeletingIssue(true);
    try {
      await issuesApi.delete(issue.issue_id);
      showToast(`Issue ${issue.issue_id} deleted.`, 'info');
      if (navState?.from && !navState.from.includes(`/issues/${issue.issue_id}`)) {
        navigate(navState.from);
      } else {
        navigate('/issues');
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to delete issue.', 'error');
      }
    } finally {
      setDeletingIssue(false);
      setDeleteIssueOpen(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading issue details..." variant="detail" />;
  }

  if (error || !issue) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <DTButton
            variant="ghost"
            size="sm"
            icon={<ArrowLeft size={15} />}
            onClick={handleBack}
          >
            {backLabel}
          </DTButton>
        </div>
        <ErrorState message={error || 'Issue not found.'} onRetry={loadIssue} />
      </div>
    );
  }

  const creatorName = user?.name || user?.user_id || 'Owner';
  const formattedEntryDate = formatIssueDate(issue.entry_date);
  const formattedDueDate = formatIssueDate(issue.due_date);

  const secondaryActorName = creatorName;

  // Render Type pill matching ProjectDetailPage theme
  const renderTypePill = (typeStr: string) => {
    const norm = (typeStr || '').trim().toLowerCase();
    const isBug = norm === 'bug';
    const isFeature = norm === 'feature';
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3px 11px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: isBug
            ? 'var(--dt-red-bg)'
            : isFeature
            ? 'var(--dt-blue-bg)'
            : 'var(--dt-slate-bg)',
          border: isBug
            ? '1px solid var(--dt-red-border)'
            : isFeature
            ? '1px solid var(--dt-blue-border)'
            : '1px solid var(--dt-slate-border)',
          color: isBug
            ? 'var(--dt-red-text)'
            : isFeature
            ? 'var(--dt-blue-text)'
            : 'var(--dt-slate-text)',
          transition: 'all 0.15s ease',
        }}
      >
        {typeStr || 'Task'}
      </span>
    );
  };

  // Render Priority pill matching ProjectDetailPage theme
  const renderPriorityPill = (priorityStr: string) => {
    const norm = (priorityStr || '').trim().toLowerCase();
    const isHigh = norm === 'high';
    const isMed = norm === 'medium';
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3px 11px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: isHigh
            ? 'var(--dt-red-bg)'
            : isMed
            ? 'var(--dt-amber-bg)'
            : 'var(--dt-green-bg)',
          border: isHigh
            ? '1px solid var(--dt-red-border)'
            : isMed
            ? '1px solid var(--dt-amber-border)'
            : '1px solid var(--dt-green-border)',
          color: isHigh
            ? 'var(--dt-red-text)'
            : isMed
            ? 'var(--dt-amber-text)'
            : 'var(--dt-green-text)',
          transition: 'all 0.15s ease',
        }}
      >
        {priorityStr}
      </span>
    );
  };

  // Render Status pill matching ProjectDetailPage theme
  const renderStatusPill = (statusStr: string) => {
    const norm = (statusStr || '').trim().toLowerCase();
    const isInProgress = norm.includes('progress');
    const isReview = norm.includes('review');
    const isCompleted = norm.includes('complete') || norm.includes('resolve') || norm.includes('close');
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3px 11px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: isInProgress
            ? 'var(--dt-blue-bg)'
            : isReview
            ? 'var(--dt-amber-bg)'
            : isCompleted
            ? 'var(--dt-green-bg)'
            : 'var(--dt-slate-bg)',
          border: isInProgress
            ? '1px solid var(--dt-blue-border)'
            : isReview
            ? '1px solid var(--dt-amber-border)'
            : isCompleted
            ? '1px solid var(--dt-green-border)'
            : '1px solid var(--dt-slate-border)',
          color: isInProgress
            ? 'var(--dt-blue-text)'
            : isReview
            ? 'var(--dt-amber-text)'
            : isCompleted
            ? 'var(--dt-green-text)'
            : 'var(--dt-slate-text)',
          transition: 'all 0.15s ease',
        }}
      >
        {statusStr}
      </span>
    );
  };

  // Activity items: created + existing comments/attachments + live edit/delete/add log
  const getLogIcon = (kind: ActivityEventEntry['kind']) => {
    if (kind === 'attachment_add') return <Paperclip size={14} />;
    if (kind === 'attachment_delete' || kind === 'comment_delete') return <Trash2 size={14} />;
    if (kind === 'comment_edit' || kind === 'issue_edit') return <Edit3 size={14} />;
    if (kind === 'status_change') return <Activity size={14} />;
    if (kind === 'priority_change') return <Flag size={14} />;
    if (kind === 'type_change') return <Sparkles size={14} />;
    if (kind === 'due_change') return <Calendar size={14} />;
    return <MessageSquare size={14} />;
  };

  const loggedCommentRefIds = new Set(
    activityLog.filter((e) => e.kind === 'comment_add' && e.refId).map((e) => e.refId as string)
  );
  const loggedAttachmentRefIds = new Set(
    activityLog.filter((e) => e.kind === 'attachment_add' && e.refId).map((e) => e.refId as string)
  );

  const activityItems = [
    {
      id: 'act-created',
      title: 'Issue created',
      subtitle: `${creatorName} created this issue.`,
      timestamp: formattedEntryDate,
      icon: <Edit3 size={15} />,
      badgeBg: 'var(--soodoh-elevated-7)',
      badgeBorder: 'var(--dt-border-default)',
      badgeColor: 'var(--dt-secondary)',
    },
    ...(issue.comments || [])
      .filter((c) => !loggedCommentRefIds.has(`comment-${c.comment_id}`))
      .map((c) => ({
        id: `act-comment-${c.comment_id}`,
        title: 'Comment added',
        subtitle: `${c.author_name || c.author_user_id || creatorName} added a comment.`,
        timestamp: formatCommentTimestamp(c.date, issue.entry_date),
        icon: <MessageSquare size={14} />,
        badgeBg: 'var(--soodoh-elevated-7)',
        badgeBorder: 'var(--dt-border-default)',
        badgeColor: 'var(--dt-secondary)',
      })),
    ...attachments
      .filter((att) => !loggedAttachmentRefIds.has(`attachment-${att.id}`))
      .map((att) => ({
        id: `act-attachment-${att.id}`,
        title: 'Attachment added',
        subtitle: `${creatorName} attached ${att.name} (${att.sizeLabel}).`,
        timestamp: att.dateLabel || formattedEntryDate,
        icon: <Paperclip size={14} />,
        badgeBg: 'var(--soodoh-elevated-7)',
        badgeBorder: 'var(--dt-border-default)',
        badgeColor: 'var(--dt-secondary)',
      })),
    ...activityLog.map((entry) => ({
      id: entry.id,
      title: entry.title,
      subtitle: entry.subtitle,
      timestamp: entry.timestamp,
      icon: getLogIcon(entry.kind),
      badgeBg: 'var(--soodoh-elevated-7)',
      badgeBorder: 'var(--dt-border-default)',
      badgeColor: 'var(--dt-secondary)',
    })),
  ];

  // Reverse so the newest (current) activity and comment always appear at the top on page load
  const displayedActivityItems = [...activityItems].reverse();
  const displayedComments = [...(issue.comments || [])].reverse();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%' }}>
      {/* Full-Width Top Navigation Header: Back Button (left) + Edit Issue (right) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          width: '100%',
        }}
      >
        <button
          type="button"
          onClick={handleBack}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--dt-light)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 13.5,
            fontWeight: 500,
            cursor: 'pointer',
            padding: 0,
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--dt-white)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--dt-light)';
          }}
        >
          <ArrowLeft size={15} />
          <span>{backLabel}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="dt-btn dt-btn-outline dt-btn-sm"
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              gap: 7,
            }}
          >
            <Edit3 size={14} />
            <span>Edit Issue</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteIssueOpen(true)}
            className="dt-btn dt-btn-danger dt-btn-sm"
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              gap: 7,
            }}
          >
            <Trash2 size={14} />
            <span>Delete Issue</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Content Grid with clean alignment */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.6fr) minmax(330px, 370px)',
          gap: 20,
          alignItems: 'stretch',
          width: '100%',
        }}
      >
        {/* =================================================================
            LEFT COLUMN: Details + Attachments + Activity
            ================================================================= */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            minWidth: 0,
            height: '100%',
          }}
        >
          {/* Issue ID + Type Badge + Large Title + Description */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'var(--dt-secondary)',
                marginBottom: 4,
              }}
            >
              <span>Issue</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 500,
                  color: 'var(--dt-light)',
                  letterSpacing: '0.01em',
                }}
              >
                {issue.issue_id}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(issue.issue_id);
                  showToast('Issue ID copied.', 'info');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--dt-secondary)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  padding: 2,
                }}
                aria-label="Copy Issue ID"
              >
                <Copy size={14} />
              </button>
              {renderTypePill(issue.type)}
            </div>

            <h1
              className="dt-page-heading"
              style={{
                margin: '10px 0 12px 0',
                fontSize: 24,
                fontWeight: 700,
                color: 'var(--dt-white)',
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              <span style={{ color: 'var(--dt-secondary)', fontWeight: 600, marginRight: 6 }}>
                Issue:
              </span>
              {issue.title}
            </h1>

          <div
            style={{
              color: 'var(--dt-light)',
              fontSize: 14,
              lineHeight: 1.65,
              whiteSpace: 'pre-wrap',
            }}
          >
            {issue.description}
          </div>
        </div>

        {/* Attachments Card */}
        <div className="dt-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingBottom: 14,
              borderBottom: '1px solid var(--dt-border-subtle)',
              marginBottom: 16,
            }}
          >
            <span style={sectionIconBadgeStyle}>
              <Paperclip size={15} />
            </span>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--dt-white)' }}>
              Attachments ({attachments.length})
            </h3>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileSelected}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
              gap: 12,
              alignItems: 'stretch',
            }}
          >
            {attachments.map((att) => {
              const isImg = att.kind === 'image' || /\.(png|jpe?g|gif|webp|svg)$/i.test(att.name);
              return (
                <div
                  key={att.id}
                  onClick={() => handleOpenAttachmentPreview(att)}
                  title={`Click to preview ${att.name}`}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--dt-bg-subtle)',
                    border: '1px solid var(--dt-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--dt-border-default)';
                    e.currentTarget.style.background = 'var(--dt-bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--dt-border-subtle)';
                    e.currentTarget.style.background = 'var(--dt-bg-subtle)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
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
                        color: 'var(--dt-white)',
                        flexShrink: 0,
                      }}
                    >
                      {isImg ? <ImageIcon size={16} /> : <FileText size={16} />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--dt-white)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {att.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)', marginTop: 2 }}>
                        {att.sizeLabel} · {att.dateLabel}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Delete ${att.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAttachment(att.id);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--dt-secondary)',
                      padding: 4,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: 4,
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--dt-red-light)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--dt-secondary)';
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}

            {/* + Add Attachment Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                background: 'transparent',
                border: '1px dashed var(--dt-border-default)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                color: 'var(--dt-secondary)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                minHeight: 56,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--dt-border-active, rgba(255, 255, 255, 0.25))';
                e.currentTarget.style.color = 'var(--dt-white)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--dt-border-default)';
                e.currentTarget.style.color = 'var(--dt-secondary)';
              }}
            >
              <Plus size={15} />
              <span>Add Attachment</span>
            </div>
          </div>
        </div>

        {/* Activity & Comments Split Card (Vertical divider down the middle) */}
        <div
          className="dt-card"
          style={{
            padding: '18px 20px',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 1px minmax(0, 1fr)',
            gap: 20,
            height: 360,
            overflow: 'hidden',
            alignItems: 'stretch',
          }}
        >
          {/* Left Half: Activity */}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, height: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                paddingBottom: 14,
                borderBottom: '1px solid var(--dt-border-subtle)',
                flexShrink: 0,
              }}
            >
              <span style={sectionIconBadgeStyle}>
                <Activity size={15} />
              </span>
              <h3
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                }}
              >
                Activity ({displayedActivityItems.length})
              </h3>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                paddingTop: 14,
                paddingBottom: 8,
                paddingRight: 6,
                position: 'relative',
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
              }}
            >
              {displayedActivityItems.map((act, idx) => {
                const isLast = idx === displayedActivityItems.length - 1;
                return (
                  <div
                    key={act.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 10,
                      position: 'relative',
                      paddingBottom: isLast ? 0 : 18,
                    }}
                  >
                    {!isLast && (
                      <div
                        style={{
                          position: 'absolute',
                          left: 16,
                          top: 34,
                          bottom: 0,
                          width: 1,
                          background: 'var(--dt-border-subtle)',
                        }}
                      />
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: act.badgeBg,
                          border: `1px solid ${act.badgeBorder}`,
                          color: act.badgeColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          zIndex: 1,
                        }}
                      >
                        {act.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dt-white)' }}>
                          {act.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--dt-secondary)', marginTop: 2 }}>
                          {act.subtitle}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: 11,
                        color: 'var(--dt-secondary)',
                        whiteSpace: 'nowrap',
                        paddingTop: 2,
                        flexShrink: 0,
                      }}
                    >
                      {act.timestamp}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center Vertical Divider Line */}
          <div
            aria-hidden="true"
            style={{
              width: 1,
              background: 'var(--dt-border-subtle)',
              alignSelf: 'stretch',
            }}
          />

          {/* Right Half: Written Comments */}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, height: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                paddingBottom: 14,
                borderBottom: '1px solid var(--dt-border-subtle)',
                flexShrink: 0,
              }}
            >
              <span style={sectionIconBadgeStyle}>
                <MessageSquare size={15} />
              </span>
              <h3
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                }}
              >
                Comments ({displayedComments.length})
              </h3>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                paddingTop: 14,
                paddingBottom: 8,
                paddingRight: 6,
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
              }}
            >
              {displayedComments.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--dt-secondary)', padding: '6px 0' }}>
                  No comments yet.
                </div>
              ) : (
                displayedComments.map((c: CommentItem) => {
                  const displayName = c.author_name || c.author_user_id || creatorName;
                  return (
                    <div
                      key={c.comment_id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10,
                        paddingBottom: 10,
                        borderBottom: '1px solid var(--dt-border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 9999,
                            background: 'var(--dt-chip-bg)',
                            boxShadow: 'var(--dt-chip-shadow)',
                            color: 'var(--dt-white)',
                            fontSize: 11.5,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {displayName.charAt(0).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--dt-white)' }}>
                              {displayName}
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--dt-secondary)' }}>
                              {formatCommentTimestamp(c.date, issue.entry_date)}
                            </span>
                          </div>

                          {editingCommentId === c.comment_id ? (
                            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <textarea
                                rows={2}
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  borderRadius: 8,
                                  border: '1px solid var(--dt-border-default)',
                                  background: 'var(--dt-bg-subtle)',
                                  color: 'var(--dt-white)',
                                  fontSize: 13,
                                  lineHeight: 1.5,
                                  resize: 'vertical',
                                  fontFamily: 'inherit',
                                }}
                                autoFocus
                              />
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                                <DTButton
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditingCommentText('');
                                  }}
                                  disabled={savingComment}
                                >
                                  Cancel
                                </DTButton>
                                <DTButton
                                  type="button"
                                  size="xs"
                                  variant="primary"
                                  loading={savingComment}
                                  disabled={!editingCommentText.trim()}
                                  onClick={() => handleSaveCommentEdit(c.comment_id)}
                                >
                                  Save
                                </DTButton>
                              </div>
                            </div>
                          ) : (
                            <div
                              style={{
                                marginTop: 3,
                                fontSize: 13,
                                color: 'var(--dt-light)',
                                lineHeight: 1.5,
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-word',
                              }}
                            >
                              {c.content}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ position: 'relative' }}>
                        <button
                          type="button"
                          data-menu-trigger="comment"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveCommentMenuId((prev) =>
                              prev === c.comment_id ? null : c.comment_id
                            );
                          }}
                          aria-label="Comment options"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--dt-secondary)',
                            cursor: 'pointer',
                            padding: '3px 4px',
                            borderRadius: 6,
                            display: 'inline-flex',
                          }}
                        >
                          <MoreHorizontal size={15} />
                        </button>

                        {activeCommentMenuId === c.comment_id && (
                          <div
                            role="menu"
                            className="dt-soodoh-dropdown-menu"
                            style={{
                              position: 'absolute',
                              right: 0,
                              top: 'calc(100% + 4px)',
                              minWidth: 140,
                              zIndex: 40,
                              padding: 4,
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              className="dt-soodoh-dropdown-option"
                              onClick={() => handleStartEditComment(c)}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="dt-soodoh-dropdown-option"
                              onClick={() => {
                                setActiveCommentMenuId(null);
                                navigator.clipboard.writeText(c.content);
                                showToast('Comment copied.', 'info');
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                                <Copy size={13} />
                                <span>Copy Text</span>
                              </span>
                            </button>
                            <div style={{ borderTop: '1px solid var(--dt-border-subtle)', margin: '3px 0' }} />
                            <button
                              type="button"
                              role="menuitem"
                              className="dt-soodoh-dropdown-option"
                              onClick={() => {
                                setActiveCommentMenuId(null);
                                handleDeleteComment(c.comment_id);
                              }}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--dt-red-light)' }}>
                                <Trash2 size={13} />
                                <span>Delete</span>
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          RIGHT COLUMN: Issue Information + Comments
          (Matching reference screenshot with all interactive dropdowns!)
          ================================================================= */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          minWidth: 0,
          height: '100%',
        }}
      >
        {/* CARD 1: Issue Information */}
        <div className="dt-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingBottom: 14,
              borderBottom: '1px solid var(--dt-border-subtle)',
            }}
          >
            <span style={sectionIconBadgeStyle}>
              <FileText size={15} />
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: 15,
                fontWeight: 600,
                color: 'var(--dt-white)',
              }}
            >
              Issue Information
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {[
              {
                label: 'Project',
                leftIcon: <Folder size={14} />,
                value: (
                  <Link
                    to={`/projects/${issue.project_id}`}
                    state={{
                      from: navState?.origin || navState?.from || '/projects',
                      fromLabel: navState?.originLabel || navState?.fromLabel || 'Projects',
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: 'var(--dt-white)',
                      fontWeight: 500,
                      textDecoration: 'none',
                    }}
                  >
                    <Folder size={14} style={{ color: 'var(--dt-secondary)' }} />
                    <span>{issue.project_name}</span>
                  </Link>
                ),
              },
              {
                label: 'Type',
                leftIcon: <Sparkles size={14} />,
                value: (
                  <div
                    ref={typeMenuRef}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      position: 'relative',
                    }}
                  >
                    <Flag
                      size={13.5}
                      style={{
                        color: 'var(--dt-secondary)',
                      }}
                    />
                    <button
                      type="button"
                      disabled={updatingType}
                      onClick={() => setTypeMenuOpen((prev) => !prev)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        display: 'inline-flex',
                      }}
                      title="Click to change type"
                    >
                      {renderTypePill(issue.type)}
                    </button>

                    {typeMenuOpen && (
                      <div
                        role="menu"
                        className="dt-soodoh-dropdown-menu"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 'calc(100% + 6px)',
                          width: 150,
                          zIndex: 50,
                          padding: 5,
                        }}
                      >
                        {ALL_TYPES.map((t) => (
                          <button
                            key={t}
                            type="button"
                            role="menuitem"
                            className={`dt-soodoh-dropdown-option ${
                              issue.type === t ? 'selected' : ''
                            }`}
                            onClick={() => handleQuickTypeChange(t)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              padding: '5px 8px',
                              borderRadius: 6,
                            }}
                          >
                            <span>{renderTypePill(t)}</span>
                            {issue.type === t && (
                              <Check size={13} style={{ flexShrink: 0, marginLeft: 6 }} />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                label: 'Priority',
                leftIcon: <Flag size={14} />,
                value: (
                  <div
                    ref={priorityMenuRef}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      position: 'relative',
                    }}
                  >
                    <Flag
                      size={13.5}
                      style={{
                        color: 'var(--dt-secondary)',
                      }}
                    />
                    <button
                      type="button"
                      disabled={updatingPriority}
                      onClick={() => setPriorityMenuOpen((prev) => !prev)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        display: 'inline-flex',
                      }}
                      title="Click to change priority"
                    >
                      {renderPriorityPill(issue.priority)}
                    </button>

                    {priorityMenuOpen && (
                      <div
                        role="menu"
                        className="dt-soodoh-dropdown-menu"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 'calc(100% + 6px)',
                          width: 140,
                          zIndex: 50,
                          padding: 5,
                        }}
                      >
                        {ALL_PRIORITIES.map((p) => (
                          <button
                            key={p}
                            type="button"
                            role="menuitem"
                            className={`dt-soodoh-dropdown-option ${
                              issue.priority === p ? 'selected' : ''
                            }`}
                            onClick={() => handleQuickPriorityChange(p)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              padding: '5px 8px',
                              borderRadius: 6,
                            }}
                          >
                            <span>{renderPriorityPill(p)}</span>
                            {issue.priority === p && (
                              <Check size={13} style={{ flexShrink: 0, marginLeft: 6 }} />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                label: 'Status',
                leftIcon: <Circle size={13.5} strokeWidth={2.2} />,
                value: (
                  <div
                    ref={statusMenuRef}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      position: 'relative',
                    }}
                  >
                    <CircleDot
                      size={13.5}
                      style={{
                        color: 'var(--dt-secondary)',
                      }}
                    />
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => setStatusMenuOpen((prev) => !prev)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        display: 'inline-flex',
                      }}
                      title="Click to change status"
                    >
                      {renderStatusPill(issue.status)}
                    </button>

                    {statusMenuOpen && (
                      <div
                        role="menu"
                        className="dt-soodoh-dropdown-menu"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 'calc(100% + 6px)',
                          width: 155,
                          zIndex: 50,
                          padding: 5,
                        }}
                      >
                        {ALL_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            role="menuitem"
                            className={`dt-soodoh-dropdown-option ${
                              issue.status === st ? 'selected' : ''
                            }`}
                            onClick={() => handleQuickStatusChange(st)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              padding: '5px 8px',
                              borderRadius: 6,
                            }}
                          >
                            <span>{renderStatusPill(st)}</span>
                            {issue.status === st && (
                              <Check size={13} style={{ flexShrink: 0, marginLeft: 6 }} />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                label: 'Entry Date',
                leftIcon: <Calendar size={14} />,
                value: (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: 'var(--dt-white)',
                      fontSize: 13,
                    }}
                  >
                    <Calendar size={14} style={{ color: 'var(--dt-secondary)' }} />
                    <span>{formattedEntryDate}</span>
                  </span>
                ),
              },
              {
                label: 'Due Date',
                leftIcon: <Calendar size={14} />,
                value: (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: 'var(--dt-white)',
                      fontSize: 13,
                    }}
                  >
                    <Calendar size={14} style={{ color: 'var(--dt-secondary)' }} />
                    <span>{formattedDueDate}</span>
                  </span>
                ),
              },
              {
                label: 'Notification',
                leftIcon: <Bell size={14} />,
                value: (
                  <button
                    type="button"
                    onClick={() => handleToggleNotification(!issue.notification)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                    title="Click to toggle notifications"
                  >
                    <Bell
                      size={14}
                      style={{
                        color: 'var(--dt-secondary)',
                      }}
                    />
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '2.5px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 500,
                        background: issue.notification
                          ? 'var(--dt-green-bg)'
                          : 'var(--dt-bg-subtle)',
                        border: issue.notification
                          ? '1px solid var(--dt-green-border)'
                          : '1px solid var(--dt-border-subtle)',
                        color: issue.notification ? 'var(--dt-green-text)' : 'var(--dt-secondary)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {issue.notification ? 'Enabled' : 'Disabled'}
                    </span>
                  </button>
                ),
              },
            ].map((row, idx, arr) => (
              <div
                key={row.label}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '128px 1fr',
                  gap: 10,
                  padding: '11px 0',
                  borderBottom:
                    idx < arr.length - 1
                      ? '1px solid var(--dt-border-subtle)'
                      : 'none',
                  alignItems: 'center',
                  fontSize: 13,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    color: 'var(--dt-secondary)',
                  }}
                >
                  {row.leftIcon}
                  <span>{row.label}</span>
                </div>
                <div style={{ minWidth: 0 }}>{row.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Comments Section */}
        <div
          className="dt-card"
          style={{
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingBottom: 14,
              borderBottom: '1px solid var(--dt-border-subtle)',
            }}
          >
            <span style={sectionIconBadgeStyle}>
              <MessageSquare size={15} />
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: 15,
                fontWeight: 600,
                color: 'var(--dt-white)',
              }}
            >
              Comments ({(issue.comments || []).length})
            </h3>
          </div>

          {/* Unified Comment Input Box (Written comments display inside the split Activity | Comments card) */}
          <form
            onSubmit={handleAddComment}
            style={{
              marginTop: 14,
              borderRadius: 10,
              border: '1px solid var(--dt-border-subtle)',
              background: 'var(--dt-bg-subtle)',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <textarea
              rows={3}
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              style={{
                width: '100%',
                minHeight: 76,
                maxHeight: 180,
                overflowY: 'auto',
                padding: 0,
                boxSizing: 'border-box',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                color: 'var(--dt-white)',
                fontSize: 13.5,
                fontFamily: 'inherit',
                lineHeight: 1.5,
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  if (newComment.trim() && !postingComment) {
                    handleAddComment(e);
                  }
                }
              }}
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach file"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--dt-secondary)',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'inline-flex',
                }}
              >
                <Paperclip size={16} />
              </button>

              <button
                type="submit"
                disabled={!newComment.trim() || postingComment}
                className="dt-btn dt-btn-primary dt-btn-sm"
                style={{
                  height: 32,
                  padding: '0 14px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>Add Comment</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

      {/* Attachment Preview / Viewer Modal */}
      {previewAttachment && (
        <DTModal
          open={Boolean(previewAttachment)}
          onClose={() => setPreviewAttachment(null)}
          title={previewAttachment.name}
          subtitle={`${previewAttachment.sizeLabel} · ${previewAttachment.dateLabel} · ${
            previewAttachment.kind === 'image' ? 'Image Viewer' : 'File Viewer'
          }`}
          icon={
            previewAttachment.kind === 'image' ? (
              <ImageIcon size={18} />
            ) : (
              <FileText size={18} />
            )
          }
          maxWidth="780px"
          footer={
            <>
              <DTButton
                variant="danger"
                size="sm"
                icon={<Trash2 size={14} />}
                onClick={() => handleDeleteAttachment(previewAttachment.id)}
              >
                Delete File
              </DTButton>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {previewAttachment.dataUrl && (
                  <DTButton
                    variant="outline"
                    size="sm"
                    icon={<Download size={14} />}
                    onClick={() => handleDownloadAttachment(previewAttachment)}
                  >
                    Download
                  </DTButton>
                )}
                <DTButton
                  variant="primary"
                  size="sm"
                  onClick={() => setPreviewAttachment(null)}
                >
                  Close
                </DTButton>
              </div>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Viewer Toolbar */}
            {previewAttachment.kind === 'image' && previewAttachment.dataUrl ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: 'var(--dt-pill-subtle-bg)',
                  border: 'none',
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--dt-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                  Zoom: {Math.round(imageZoom * 100)}%
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setImageZoom((z) => Math.max(0.2, Number((z - 0.2).toFixed(2))))}
                    disabled={imageZoom <= 0.2}
                    className="dt-btn dt-btn-outline dt-btn-sm"
                    style={{ width: 28, height: 28, padding: 0, borderRadius: 9999, fontSize: 12 }}
                    aria-label="Zoom out"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageZoom(1)}
                    className="dt-btn dt-btn-outline dt-btn-sm"
                    style={{ width: 28, height: 28, padding: 0, borderRadius: 9999, fontSize: 12 }}
                    aria-label="Reset zoom"
                  >
                    <RotateCcw size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageZoom((z) => Math.min(2, Number((z + 0.2).toFixed(2))))}
                    disabled={imageZoom >= 2}
                    className="dt-btn dt-btn-outline dt-btn-sm"
                    style={{ width: 28, height: 28, padding: 0, borderRadius: 9999, fontSize: 12 }}
                    aria-label="Zoom in"
                  >
                    <ZoomIn size={13} />
                  </button>
                </div>
              </div>
            ) : previewAttachment.textContent ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: 'var(--dt-pill-subtle-bg)',
                  border: 'none',
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
                  Text / Log file preview
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(previewAttachment.textContent || '');
                    showToast('File contents copied to clipboard.', 'info');
                  }}
                  className="dt-btn dt-btn-outline dt-btn-sm"
                  style={{ height: 28, padding: '0 10px', fontSize: 12, gap: 6 }}
                >
                  <Copy size={12} />
                  <span>Copy Text</span>
                </button>
              </div>
            ) : null}

            {/* Main Viewer Content */}
            {previewAttachment.kind === 'image' && previewAttachment.dataUrl ? (
              <div
                style={{
                  minHeight: 320,
                  maxHeight: '60vh',
                  overflow: 'auto',
                  borderRadius: 14,
                  border: 'none',
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 8,
                }}
              >
                <img
                  src={previewAttachment.dataUrl}
                  alt={previewAttachment.name}
                  style={{
                    maxWidth: imageZoom === 1 ? '100%' : 'none',
                    maxHeight: imageZoom === 1 ? '54vh' : 'none',
                    width: imageZoom === 1 ? 'auto' : `${Math.round(imageZoom * 100)}%`,
                    height: 'auto',
                    borderRadius: 8,
                    objectFit: 'contain',
                    display: 'block',
                    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.22)',
                  }}
                />
              </div>
            ) : previewAttachment.textContent ? (
              <div
                style={{
                  minHeight: 260,
                  maxHeight: '56vh',
                  overflow: 'auto',
                  borderRadius: 14,
                  border: 'none',
                  background: 'var(--dt-bg-subtle)',
                  padding: '14px 16px',
                }}
              >
                <pre
                  style={{
                    margin: 0,
                    fontFamily: 'var(--dt-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
                    fontSize: 12.5,
                    lineHeight: 1.65,
                    color: 'var(--dt-white)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {previewAttachment.textContent}
                </pre>
              </div>
            ) : previewAttachment.dataUrl &&
              (previewAttachment.mimeType === 'application/pdf' ||
                /\.pdf$/i.test(previewAttachment.name)) ? (
              <iframe
                src={previewAttachment.dataUrl}
                title={previewAttachment.name}
                style={{
                  width: '100%',
                  height: '58vh',
                  border: '1px solid var(--dt-border-subtle)',
                  borderRadius: 10,
                  background: 'var(--dt-bg-subtle)',
                }}
              />
            ) : (
              <div
                style={{
                  padding: '36px 24px',
                  borderRadius: 10,
                  border: '1px solid var(--dt-border-subtle)',
                  background: 'var(--dt-bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    background: 'var(--soodoh-elevated-5)',
                    border: '1px solid var(--dt-border-default)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--dt-white)',
                  }}
                >
                  <FileText size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--dt-white)' }}>
                    {previewAttachment.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--dt-secondary)', marginTop: 4 }}>
                    {previewAttachment.sizeLabel} · Uploaded {previewAttachment.dateLabel}
                  </div>
                </div>
                {previewAttachment.dataUrl && (
                  <DTButton
                    variant="outline"
                    size="sm"
                    icon={<Download size={14} />}
                    onClick={() => handleDownloadAttachment(previewAttachment)}
                  >
                    Download File
                  </DTButton>
                )}
              </div>
            )}
          </div>
        </DTModal>
      )}

      {/* Edit Issue Modal */}
      <CreateIssueModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialIssue={issue}
        onSaved={(updated) => {
          if (issue) {
            if (issue.status !== updated.status) {
              pushActivityEvent(updated.issue_id, 'status_change', 'Status changed', `${issue.status} → ${updated.status}`);
            }
            if (issue.priority !== updated.priority) {
              pushActivityEvent(updated.issue_id, 'priority_change', 'Priority changed', `${issue.priority} → ${updated.priority}`);
            }
            if (issue.type !== updated.type) {
              pushActivityEvent(updated.issue_id, 'type_change', 'Type changed', `${issue.type} → ${updated.type}`);
            }
            if (issue.due_date !== updated.due_date) {
              pushActivityEvent(
                updated.issue_id,
                'due_change',
                'Due date changed',
                `${issue.due_date ? formatIssueDate(issue.due_date) : 'None'} → ${updated.due_date ? formatIssueDate(updated.due_date) : 'None'}`
              );
            }
            if (issue.title !== updated.title || issue.description !== updated.description) {
              const what =
                issue.title !== updated.title && issue.description !== updated.description
                  ? 'Title & description updated.'
                  : issue.title !== updated.title
                    ? 'Title updated.'
                    : 'Description updated.';
              pushActivityEvent(updated.issue_id, 'issue_edit', 'Issue updated', `${creatorName}: ${what}`);
            }
          }
          setIssue(updated);
          const cached = issueMemoryCache.get(updated.issue_id);
          if (cached) {
            issueMemoryCache.set(updated.issue_id, { ...cached, issue: updated });
          }
          setEditModalOpen(false);
          showToast('Issue updated.', 'success');
          loadIssue(true);
        }}
      />

      {/* Delete Issue Confirmation */}
      <ConfirmDialog
        open={deleteIssueOpen}
        onClose={() => setDeleteIssueOpen(false)}
        onConfirm={handleDeleteIssue}
        loading={deletingIssue}
        title={`Delete Issue ${issue.issue_id}?`}
        description={`Are you sure you want to permanently delete issue ${issue.issue_id} ("${issue.title}")?`}
        confirmLabel="Delete Issue"
      />
    </div>
  );
};
