import type { BadgeTone } from '../../ui/Badge';
import type { CourseStatus } from './instructorApi';

export interface StatusMeta {
  label: string;
  tone: BadgeTone;
  summary: string;
}

const STATUS_META: Record<CourseStatus, StatusMeta> = {
  Draft: {
    label: 'Draft',
    tone: 'amber',
    summary:
      'Only you can see this course. Finish the details and curriculum, then submit it for review.',
  },
  InReview: {
    label: 'In review',
    tone: 'teal',
    summary:
      'A reviewer is looking at this course. Editing is locked until the review is complete.',
  },
  Published: {
    label: 'Published',
    tone: 'success',
    summary:
      'This course is live in the public catalogue. Archiving removes it from the catalogue.',
  },
  Archived: {
    label: 'Archived',
    tone: 'dark',
    summary:
      'This course is hidden from the catalogue. Restore it to a draft to edit and resubmit it.',
  },
};

const UNKNOWN_STATUS: StatusMeta = {
  label: 'Unknown status',
  tone: 'amber',
  summary:
    'The server returned a status this page does not recognise. Reload the course or contact support.',
};

export function getStatusMeta(status: string): StatusMeta {
  return STATUS_META[status as CourseStatus] ?? UNKNOWN_STATUS;
}

export function isDraft(status: string): boolean {
  return status === 'Draft';
}

export function isInReview(status: string): boolean {
  return status === 'InReview';
}

export function isPublished(status: string): boolean {
  return status === 'Published';
}

export function isArchived(status: string): boolean {
  return status === 'Archived';
}

export function canDeleteDraft(course: {
  status: string;
  publishedAtUtc: string | null;
}): boolean {
  return isDraft(course.status) && !course.publishedAtUtc;
}
