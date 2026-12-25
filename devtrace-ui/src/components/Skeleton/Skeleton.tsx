import React from 'react';
import { cn } from '../../lib/cn';
import './Skeleton.css';

export type SkeletonVariant = 'rows' | 'card' | 'minimal';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  rows?: number;
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ variant = 'rows', rows = 4, className }) => {
  if (variant === 'minimal') {
    return (
      <div className={cn('dt-ui-skeleton-stack', className)} aria-busy="true" aria-label="Loading">
        <div className="dt-ui-skeleton dt-ui-skeleton-bar dt-ui-skeleton-bar--short" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={cn('dt-ui-skeleton-stack', className)} aria-busy="true" aria-label="Loading card">
        <div className="dt-ui-skeleton dt-ui-skeleton-bar--title" />
        <div className="dt-ui-skeleton dt-ui-skeleton-bar" />
        <div className="dt-ui-skeleton dt-ui-skeleton-bar dt-ui-skeleton-bar--short" />
      </div>
    );
  }

  return (
    <div className={cn('dt-ui-skeleton-stack', className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn('dt-ui-skeleton dt-ui-skeleton-bar', i === rows - 1 && 'dt-ui-skeleton-bar--short')}
        />
      ))}
    </div>
  );
};
