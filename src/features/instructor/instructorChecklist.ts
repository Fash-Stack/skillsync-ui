import type { CourseDetail } from './instructorApi';

export type PublishRuleState = 'met' | 'missing' | 'unknown';

export interface PublishRule {
  id: string;
  label: string;
  state: PublishRuleState;
  detail?: string;
}

const VIDEO_TYPE = 'Video';

export function evaluatePublishRules(course: CourseDetail): PublishRule[] {
  const sections = course.sections ?? [];
  const lessons = sections.flatMap((section) => section.lessons);
  const emptySections = sections.filter(
    (section) => section.lessons.length === 0
  );
  const videoLessons = lessons.filter((lesson) => lesson.type === VIDEO_TYPE);

  return [
    {
      id: 'title',
      label: 'A course needs a title before it can be submitted for review.',
      state: course.title.trim().length > 0 ? 'met' : 'missing',
    },
    {
      id: 'description',
      label:
        'A course needs a short description before it can be submitted for review.',
      state: course.shortDescription?.trim() ? 'met' : 'missing',
      detail: course.shortDescription?.trim()
        ? undefined
        : 'Add a short description in the course details above.',
    },
    {
      id: 'price',
      label:
        'A course needs a non-negative price before it can be submitted for review.',
      state: course.price >= 0 ? 'met' : 'missing',
    },
    {
      id: 'sections',
      label:
        'A course needs at least one section before it can be submitted for review.',
      state: sections.length > 0 ? 'met' : 'missing',
      detail: sections.length > 0 ? undefined : 'Add a section below.',
    },
    {
      id: 'lessons',
      label:
        'Every section needs at least one lesson before a course can be submitted for review.',
      state:
        sections.length > 0 && emptySections.length === 0 ? 'met' : 'missing',
      detail:
        sections.length === 0
          ? 'Add a section and at least one lesson to it.'
          : emptySections.length > 0
            ? `Sections without lessons: ${emptySections
                .map((section) => section.title)
                .join(', ')}.`
            : undefined,
    },
    {
      id: 'video',
      label:
        'Every video lesson needs a ready video before a course can be submitted for review.',
      state: videoLessons.length === 0 ? 'met' : 'unknown',
      detail:
        videoLessons.length === 0
          ? undefined
          : 'Video upload is coming soon, and the course API does not expose video readiness. Submitting will tell you if a video is not ready.',
    },
  ];
}

export function countMissingRules(rules: PublishRule[]): number {
  return rules.filter((rule) => rule.state === 'missing').length;
}

export function countUnknownRules(rules: PublishRule[]): number {
  return rules.filter((rule) => rule.state === 'unknown').length;
}

export function publishRuleStateLabel(state: PublishRuleState): string {
  if (state === 'met') return 'Met';
  if (state === 'missing') return 'Missing';
  return "Can't check";
}
