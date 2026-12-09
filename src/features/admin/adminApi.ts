import { apiRequest } from '../../shared/api/apiClient';
import type { CourseListItem, PagedResult } from '../catalogue/catalogueApi';
import type { CourseDetail } from '../instructor/instructorApi';

const AUTH = { auth: true } as const;

export const REVIEW_PAGE_SIZE = 10;

export function listCoursesInReview(
  page: number,
  pageSize: number = REVIEW_PAGE_SIZE
): Promise<PagedResult<CourseListItem>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  return apiRequest<PagedResult<CourseListItem>>(
    `/courses/review?${params.toString()}`,
    AUTH
  );
}

export function getReviewCourse(courseId: string): Promise<CourseDetail> {
  return apiRequest<CourseDetail>(`/courses/${courseId}`, AUTH);
}

export function approveCourse(courseId: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/approve`, {
    method: 'POST',
    auth: true,
  });
}

export function returnCourse(courseId: string, reason: string): Promise<void> {
  return apiRequest<void>(`/courses/${courseId}/return`, {
    method: 'POST',
    body: { reason },
    auth: true,
  });
}
