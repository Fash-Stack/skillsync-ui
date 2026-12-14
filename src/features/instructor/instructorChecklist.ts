import type { CourseDetail, CourseLesson } from './instructorApi';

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

  const titles = (list: CourseLesson[]) =>
    list.map((lesson) => lesson.title).join(', ');
  const notReadyVideos = videoLessons.filter(
    (lesson) => lesson.videoStatus !== 'Ready'
  );
  const failedVideos = notReadyVideos.filter(
    (lesson) => lesson.videoStatus === 'Failed'
  );
  const pendingVideos = notReadyVideos.filter(
    (lesson) =>
      lesson.videoStatus === 'Uploading' ||
      lesson.videoStatus === 'Processing'
  );
  const notUploadedVideos = notReadyVideos.filter(
    (lesson) => lesson.videoStatus === 'None'
  );
  const unknownVideos = notReadyVideos.filter(
    (lesson) => lesson.videoStatus == null
  );

  let videoState: PublishRuleState = 'met';
  let videoDetail: string | undefined;

  if (notReadyVideos.length > 0) {
    if (failedVideos.length > 0) {
      videoState = 'missing';
      videoDetail = `Video processing failed: ${titles(
        failedVideos
      )}. Upload the video again.`;
    } else if (pendingVideos.length > 0) {
      videoState = 'missing';
      videoDetail = `Still uploading or processing: ${titles(
        pendingVideos
      )}.`;
    } else if (notUploadedVideos.length > 0) {
      videoState = 'missing';
      videoDetail = `No video uploaded yet: ${titles(notUploadedVideos)}.`;
    } else if (unknownVideos.length > 0) {
      videoState = 'unknown';
      videoDetail =
        'Video status is not available. Reload the course and try again.';
    }
  }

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
      state: videoState,
      detail: videoDetail,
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
