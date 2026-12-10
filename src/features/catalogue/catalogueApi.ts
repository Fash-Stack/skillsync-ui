import { apiRequest } from '../../shared/api/apiClient';
import type { CourseDetail } from '../instructor/instructorApi';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface CourseListItem {
  id: string;
  instructorId: string;
  title: string;
  shortDescription: string | null;
  level: string;
  language: string;
  price: number;
  currency: string;
  status: string;
  publishedAtUtc: string | null;
}

export function listPublishedCourses(
  page: number,
  pageSize: number
): Promise<PagedResult<CourseListItem>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  return apiRequest<PagedResult<CourseListItem>>(`/courses?${params.toString()}`);
}

export function getPublishedCourse(courseId: string): Promise<CourseDetail> {
  return apiRequest<CourseDetail>(`/courses/${courseId}`);
}

export interface FreePreviewPlayLink {
  playUrl: string;
}

export function getFreePreviewPlayLink(
  courseId: string,
  lessonId: string
): Promise<FreePreviewPlayLink> {
  return apiRequest<FreePreviewPlayLink>(
    `/courses/${courseId}/lessons/${lessonId}/video/preview-play`
  );
}
