import type { ReactNode } from 'react';
import './Badge.css';

export type BadgeTone = 'amber' | 'teal' | 'dark' | 'success';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'amber', children, className = '' }: BadgeProps) {
  return (
    <span className={`ui-badge ui-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}
