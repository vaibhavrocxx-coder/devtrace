import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Flag, Loader2 } from 'lucide-react';
import { DTBadge, PriorityBadge, StatusBadge, TypeBadge } from '../ui/DTBadge';
import { issuesApi, ApiRequestError } from '../../services/api';
import { useToast } from '../feedback/ToastContext';

export interface InlinePriorityPickerProps {
  issueId: string;
  priority: string;
  onChange?: (newPriority: string) => void;
  disabled?: boolean;
}

export interface InlineStatusPickerProps {
  issueId: string;
  status: string;
  onChange?: (newStatus: string) => void;
  disabled?: boolean;
}

export interface InlineTypePickerProps {
  issueId: string;
  type: string;
  onChange?: (newType: string) => void;
  disabled?: boolean;
}

const TYPE_OPTIONS: Array<'Bug' | 'Feature' | 'Task'> = [
  'Bug',
  'Feature',
  'Task',
];

const PRIORITY_OPTIONS = [
  { value: 'High', label: 'High', variant: 'red' as const },
  { value: 'Medium', label: 'Medium', variant: 'amber' as const },
  { value: 'Low', label: 'Low', variant: 'green' as const },
];

const STATUS_OPTIONS: Array<'Draft' | 'In-progress' | 'In-review' | 'Completed'> = [
  'Draft',
  'In-progress',
  'In-review',
  'Completed',
];

export const InlinePriorityPicker: React.FC<InlinePriorityPickerProps> = ({
  issueId,
  priority,
  onChange,
  disabled = false,
}) => {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localPriority, setLocalPriority] = useState(priority);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  }>({ left: 0 });

  useEffect(() => {
    setLocalPriority(priority);
  }, [priority]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 150;
    const estimatedHeight = 135;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    if (openUpward) {
      setMenuPosition({
        bottom: window.innerHeight - rect.top + 5,
        left,
      });
    } else {
      setMenuPosition({
        top: rect.bottom + 5,
        left,
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleSelect = async (newPriority: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpen(false);

    if (newPriority === localPriority) return;

    const prevPriority = localPriority;
    setLocalPriority(newPriority);
    setLoading(true);

    try {
      await issuesApi.patch(issueId, { priority: newPriority });
      onChange?.(newPriority);
      showToast(`Priority changed to ${newPriority}.`, 'success');
    } catch (err) {
      setLocalPriority(prevPriority);
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update priority.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        className={`dt-inline-picker-btn ${loading ? 'loading' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          if (disabled || loading) return;
          updatePosition();
          setOpen((prev) => !prev);
        }}
        title="Click to change priority"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <PriorityBadge priority={localPriority} />
        {loading ? (
          <Loader2 size={11} className="dt-spin" style={{ color: 'var(--dt-secondary)', marginLeft: 2 }} />
        ) : (
          <ChevronDown size={11} className={`dt-inline-picker-chevron ${open ? 'open' : ''}`} />
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="dt-inline-picker-menu"
            style={{
              top: menuPosition.top !== undefined ? `${menuPosition.top}px` : undefined,
              bottom: menuPosition.bottom !== undefined ? `${menuPosition.bottom}px` : undefined,
              left: `${menuPosition.left}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {PRIORITY_OPTIONS.map((opt) => {
              const isSelected = opt.value.toLowerCase() === (localPriority || '').toLowerCase();
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="menuitem"
                  className={`dt-inline-picker-item ${isSelected ? 'selected' : ''}`}
                  onClick={(e) => handleSelect(opt.value, e)}
                >
                  <DTBadge variant={opt.variant} icon={<Flag size={11.5} />}>
                    {opt.label}
                  </DTBadge>
                  {isSelected && (
                    <Check size={13} style={{ color: 'var(--dt-white)', marginLeft: 'auto' }} />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

export const InlineStatusPicker: React.FC<InlineStatusPickerProps> = ({
  issueId,
  status,
  onChange,
  disabled = false,
}) => {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localStatus, setLocalStatus] = useState(status);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  }>({ left: 0 });

  useEffect(() => {
    setLocalStatus(status);
  }, [status]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 165;
    const estimatedHeight = 175;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    if (openUpward) {
      setMenuPosition({
        bottom: window.innerHeight - rect.top + 5,
        left,
      });
    } else {
      setMenuPosition({
        top: rect.bottom + 5,
        left,
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleSelect = async (newStatus: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpen(false);

    if (newStatus === localStatus) return;

    const prevStatus = localStatus;
    setLocalStatus(newStatus);
    setLoading(true);

    try {
      await issuesApi.patch(issueId, { status: newStatus });
      onChange?.(newStatus);
      showToast(`Status changed to ${newStatus}.`, 'success');
    } catch (err) {
      setLocalStatus(prevStatus);
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update status.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        className={`dt-inline-picker-btn ${loading ? 'loading' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          if (disabled || loading) return;
          updatePosition();
          setOpen((prev) => !prev);
        }}
        title="Click to change status"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <StatusBadge status={localStatus} />
        {loading ? (
          <Loader2 size={11} className="dt-spin" style={{ color: 'var(--dt-secondary)', marginLeft: 2 }} />
        ) : (
          <ChevronDown size={11} className={`dt-inline-picker-chevron ${open ? 'open' : ''}`} />
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="dt-inline-picker-menu"
            style={{
              top: menuPosition.top !== undefined ? `${menuPosition.top}px` : undefined,
              bottom: menuPosition.bottom !== undefined ? `${menuPosition.bottom}px` : undefined,
              left: `${menuPosition.left}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {STATUS_OPTIONS.map((st) => {
              const isSelected = st.toLowerCase() === (localStatus || '').toLowerCase();
              return (
                <button
                  key={st}
                  type="button"
                  role="menuitem"
                  className={`dt-inline-picker-item ${isSelected ? 'selected' : ''}`}
                  onClick={(e) => handleSelect(st, e)}
                >
                  <StatusBadge status={st} />
                  {isSelected && (
                    <Check size={13} style={{ color: 'var(--dt-white)', marginLeft: 'auto' }} />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

export const InlineTypePicker: React.FC<InlineTypePickerProps> = ({
  issueId,
  type,
  onChange,
  disabled = false,
}) => {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localType, setLocalType] = useState(type);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
  }>({ left: 0 });

  useEffect(() => {
    setLocalType(type);
  }, [type]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 145;
    const estimatedHeight = 135;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    if (openUpward) {
      setMenuPosition({
        bottom: window.innerHeight - rect.top + 5,
        left,
      });
    } else {
      setMenuPosition({
        top: rect.bottom + 5,
        left,
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleSelect = async (newType: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpen(false);

    if (newType.toLowerCase() === (localType || '').toLowerCase()) return;

    const prevType = localType;
    setLocalType(newType);
    setLoading(true);

    try {
      await issuesApi.patch(issueId, { type: newType });
      onChange?.(newType);
      showToast(`Type changed to ${newType}.`, 'success');
    } catch (err) {
      setLocalType(prevType);
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update type.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        className={`dt-inline-picker-btn ${loading ? 'loading' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          if (disabled || loading) return;
          updatePosition();
          setOpen((prev) => !prev);
        }}
        title="Click to change type"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <TypeBadge type={localType} />
        {loading ? (
          <Loader2 size={11} className="dt-spin" style={{ color: 'var(--dt-secondary)', marginLeft: 2 }} />
        ) : (
          <ChevronDown size={11} className={`dt-inline-picker-chevron ${open ? 'open' : ''}`} />
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="dt-inline-picker-menu"
            style={{
              top: menuPosition.top !== undefined ? `${menuPosition.top}px` : undefined,
              bottom: menuPosition.bottom !== undefined ? `${menuPosition.bottom}px` : undefined,
              left: `${menuPosition.left}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {TYPE_OPTIONS.map((t) => {
              const isSelected = t.toLowerCase() === (localType || '').toLowerCase();
              return (
                <button
                  key={t}
                  type="button"
                  role="menuitem"
                  className={`dt-inline-picker-item ${isSelected ? 'selected' : ''}`}
                  onClick={(e) => handleSelect(t, e)}
                >
                  <TypeBadge type={t} />
                  {isSelected && (
                    <Check size={13} style={{ color: 'var(--dt-white)', marginLeft: 'auto' }} />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};
