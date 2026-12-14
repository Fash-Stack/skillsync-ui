import { apiRequest } from '../../shared/api/apiClient';
import type { PagedResult } from '../catalogue/catalogueApi';

export type CourseStatus = 'Draft' | 'InReview' | 'Published' | 'Archived';

export interface InstructorCourse {
  id: string;
  instructorId: string;
  title: string;
  shortDescription: string | null;
  level: string;
  language: string;
  price: number;
  currency: string;
  status: CourseStatus;
  publishedAtUtc: string | null;
  returnedReason: string | null;
}

export interface CourseLesson {
  id: string;
  title: string;
  type: string;
  contentLink: string;
  durationMinutes: number;
  freePreview: boolean;
  position: number;
  /** Owner/Admin only. Video lesson with no upload yet is "None"; non-video is null. */
  videoStatus: string | null;
  /** Owner/Admin only. Video length in seconds, set when Ready. */
  durationSeconds: number | null;
  /** Owner/Admin only. Set only when the video status is Failed. */
  failureReason: string | null;
}

export interface CourseSection {
  id: string;
  title: string;
  position: number;
  lessons: CourseLesson[];
}

export interface CourseDetail {
  id: string;
  instructorId: string;
  title: string;
  shortDescription: string | null;
  level: string;
  language: string;
  price: number;
  currency: string;
  status: CourseStatus;
  createdAtUtc: string;
  publishedAtUtc: string | null;
  sections: CourseSection[];
  returnedReason: string | null;
}

export interface CreateCourseInput {
  title: string;
  price: number;
  currency: string;
  level: string;
  language: string;
}

export interface UpdateCourseInput extends CreateCourseInput {
  shortDescription: string | null;
}

export interface AddSectionInput {
  title: string;
  position?: number;
}

export interface AddLessonInput {
  title: string;
  type: string;
  contentLink: string;
  durationMinutes: number;
  freePreview: boolean;
  position?: number;
}

export interface VideoUploadLink {
  uploadId: string;
  uploadUrl: string;
}

export function requestVideoUploadLink(
  courseId: string,
  lessonId: string,
  fileType: string,
  fileSizeBytes: number
): Promise<VideoUploadLink> {
  return apiRequest<VideoUploadLink>(
    `/courses/${courseId}/lessons/${lessonId}/video/upload-link`,
    {
      method: 'POST',
      body: { fileType, fileSizeBytes },
      auth: true,
    }
  );
}

const AUTH = { auth: true } as const;

export function listMyCourses(
  page: number,
  pageSize: number
): Promise<PagedResult<InstructorCourse>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  return apiRequest<PagedResult<InstructorCourse>>(
    `/courses/mine?${params.toString()}`,
    AUTH
  );
}

export function getInstructorCourse(courseId: string): Promise<CourseDetail> {
  return apiRequest<CourseDetail>(`/courses/${courseId}`, AUTH);
}

export function createCourse(
  input: CreateCourseInput
): Promise<{ courseId: string }> {
  return apiRequest<{ courseId: string }>('/courses', {
    method: 'POST',
    body: input,
    auth: true,
  });
}

export function updateCourseDetails(
  courseId: string,
  input: UpdateCourseInput
): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}`, {
    method: 'PUT',
    body: input,
    auth: true,
  });
}

export function deleteCourse(courseId: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export function submitCourse(courseId: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/submit`, {
    method: 'POST',
    auth: true,
  });
}

export function archiveCourse(courseId: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/archive`, {
    method: 'POST',
    auth: true,
  });
}

export function restoreCourse(courseId: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/restore`, {
    method: 'POST',
    auth: true,
  });
}

export function addSection(
  courseId: string,
  input: AddSectionInput
): Promise<{ sectionId: string }> {
  return apiRequest<{ sectionId: string }>(`/courses/${courseId}/sections`, {
    method: 'POST',
    body: input,
    auth: true,
  });
}

export function removeSection(
  courseId: string,
  sectionId: string
): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/sections/${sectionId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export function moveSection(
  courseId: string,
  sectionId: string,
  newPosition: number
): Promise<void> {
  return apiRequest<void>(
    `/courses/${courseId}/sections/${sectionId}/position`,
    {
      method: 'PUT',
      body: { newPosition },
      auth: true,
    }
  );
}

export function addLesson(
  courseId: string,
  sectionId: string,
  input: AddLessonInput
): Promise<{ lessonId: string }> {
  return apiRequest<{ lessonId: string }>(
    `/courses/${courseId}/sections/${sectionId}/lessons`,
    {
      method: 'POST',
      body: input,
      auth: true,
    }
  );
}

export function removeLesson(
  courseId: string,
  sectionId: string,
  lessonId: string
): Promise<void> {
  return apiRequest<void>(
    `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}`,
    {
      method: 'DELETE',
      auth: true,
    }
  );
}

export function moveLesson(
  courseId: string,
  sectionId: string,
  lessonId: string,
  newPosition: number
): Promise<void> {
  return apiRequest<void>(
    `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}/position`,
    {
      method: 'PUT',
      body: { newPosition },
      auth: true,
    }
  );
}
