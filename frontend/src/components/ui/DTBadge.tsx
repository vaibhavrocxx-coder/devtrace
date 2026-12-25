import React from 'react';
import {
  Bug,
  CheckCircle2,
  Circle,
  CircleDashed,
  CircleDot,
  Clock,
  Flag,
  Layers,
  Sparkles,
  XCircle,
} from 'lucide-react';

export type DTBadgeVariant =
  | 'default'
  | 'solid'
  | 'light'
  | 'outline'
  | 'dashed'
  | 'muted'
  | 'red'
  | 'blue'
  | 'amber'
  | 'green'
  | 'slate';

export interface DTBadgeProps {
  children: React.ReactNode;
  variant?: DTBadgeVariant;
  icon?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const DTBadgeComponent: React.FC<DTBadgeProps> = ({
  children,
  variant = 'default',
  icon,
  className = '',
  style,
}) => {
  const variantClass = variant === 'default' ? '' : `dt-badge-${variant}`;
  return (
    <span className={`dt-badge ${variantClass} ${className}`.trim()} style={style}>
      {icon}
      <span>{children}</span>
    </span>
  );
};

export const DTBadge = React.memo(DTBadgeComponent);

/* ==========================================================================
   Exact Issue Status Icons matching reference image
   ========================================================================== */

// 1. Draft: Circular dashed outline (0% complete)
export const StatusIconDraft: React.FC<{
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ size = 15, className = '', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ flexShrink: 0, display: 'inline-block', ...style }}
    aria-hidden="true"
  >
    <circle
      cx="8"
      cy="8"
      r="6.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeDasharray="2.4 2.4"
      strokeLinecap="round"
    />
  </svg>
);

// 2. In-progress: Circle outline with right half filled solid (50% complete)
export const StatusIconInProgress: React.FC<{
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ size = 15, className = '', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ flexShrink: 0, display: 'inline-block', ...style }}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 1.8 A 6.2 6.2 0 0 1 8 14.2 Z" fill="currentColor" />
  </svg>
);

// 3. In-review: Circle outline with 3 quadrants filled solid (75% complete)
export const StatusIconInReview: React.FC<{
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ size = 15, className = '', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ flexShrink: 0, display: 'inline-block', ...style }}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 1.8 A 6.2 6.2 0 1 1 1.8 8 L8 8 Z" fill="currentColor" />
  </svg>
);

// 4. Completed: Solid circle with crisp checkmark (100% complete)
export const StatusIconCompleted: React.FC<{
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ size = 15, className = '', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ flexShrink: 0, display: 'inline-block', ...style }}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="7.2" fill="currentColor" />
    <path
      d="M4.8 8.1 L6.9 10.3 L11.2 5.8"
      stroke="#ffffff"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export type IssueStatusType = 'Draft' | 'In-progress' | 'In-review' | 'Completed';

export interface StatusBadgeProps {
  status: string;
  iconOnly?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent) => void;
}

const getStatusConfig = (statusStr: string) => {
  const norm = (statusStr || '').trim().toLowerCase().replace(/_/g, ' ');
  if (norm === 'draft' || norm === 'open') {
    return {
      key: 'draft',
      label: norm === 'open' ? 'Draft' : 'Draft',
      canonical: 'Draft' as IssueStatusType,
      className: 'dt-status-draft',
      icon: <StatusIconDraft size={14} />,
    };
  }
  if (norm === 'in-progress' || norm === 'in progress' || norm === 'progress') {
    return {
      key: 'in-progress',
      label: 'In-progress',
      canonical: 'In-progress' as IssueStatusType,
      className: 'dt-status-in-progress',
      icon: <StatusIconInProgress size={14} />,
    };
  }
  if (norm === 'in-review' || norm === 'in review' || norm === 'review') {
    return {
      key: 'in-review',
      label: 'In-review',
      canonical: 'In-review' as IssueStatusType,
      className: 'dt-status-in-review',
      icon: <StatusIconInReview size={14} />,
    };
  }
  if (
    norm === 'completed' ||
    norm === 'resolved' ||
    norm === 'closed' ||
    norm === 'done' ||
    norm === 'active'
  ) {
    return {
      key: 'completed',
      label: 'Completed',
      canonical: 'Completed' as IssueStatusType,
      className: 'dt-status-completed',
      icon: <StatusIconCompleted size={14} />,
    };
  }
  return {
    key: 'draft',
    label: statusStr || 'Draft',
    canonical: 'Draft' as IssueStatusType,
    className: 'dt-status-draft',
    icon: <StatusIconDraft size={14} />,
  };
};

const StatusBadgeComponent: React.FC<StatusBadgeProps> = ({
  status,
  iconOnly = false,
  className = '',
  style,
  onClick,
}) => {
  const config = getStatusConfig(status);
  return (
    <span
      className={`dt-status-pill ${config.className} ${iconOnly ? 'icon-only' : ''} ${
        onClick ? 'clickable' : ''
      } ${className}`.trim()}
      style={style}
      onClick={onClick}
      title={iconOnly ? config.label : undefined}
    >
      {config.icon}
      {!iconOnly && <span>{config.label}</span>}
    </span>
  );
};

export const StatusBadge = React.memo(StatusBadgeComponent);
export const IssueStatusBadge = React.memo(StatusBadgeComponent);

const PriorityBadgeComponent: React.FC<{ priority?: string | null }> = ({ priority }) => {
  const normalized = (priority || '').trim().toLowerCase();
  if (normalized === 'high') {
    return (
      <DTBadge variant="red" icon={<Flag size={11.5} />}>
        High
      </DTBadge>
    );
  }
  if (normalized === 'medium' || normalized === 'med') {
    return (
      <DTBadge variant="amber" icon={<Flag size={11.5} />}>
        Medium
      </DTBadge>
    );
  }
  return (
    <DTBadge variant="green" icon={<Flag size={11.5} />}>
      {priority || 'Low'}
    </DTBadge>
  );
};

export const PriorityBadge = React.memo(PriorityBadgeComponent);

const TypeBadgeComponent: React.FC<{ type?: string | null }> = ({ type }) => {
  const normalized = (type || '').trim().toLowerCase();
  if (normalized === 'bug') {
    return (
      <DTBadge variant="red" icon={<Bug size={12} />}>
        Bug
      </DTBadge>
    );
  }
  if (normalized === 'feature') {
    return (
      <DTBadge variant="blue" icon={<Sparkles size={12} />}>
        Feature
      </DTBadge>
    );
  }
  if (normalized === 'task' || !normalized) {
    return (
      <DTBadge variant="slate" icon={<Layers size={12} />}>
        Task
      </DTBadge>
    );
  }
  return (
    <DTBadge variant="amber" icon={<Layers size={12} />}>
      {type || 'Task'}
    </DTBadge>
  );
};

export const TypeBadge = React.memo(TypeBadgeComponent);
