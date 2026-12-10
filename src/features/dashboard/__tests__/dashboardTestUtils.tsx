/**
 * Shared utilities for dashboard tests.
 * Re-exports everything from instructorTestUtils and adds fetch-mocking helpers.
 */
export {
  renderWithAuth,
  resetAuth,
  signIn,
  jsonResponse,
  makeAccessToken,
} from '../../instructor/__tests__/instructorTestUtils';

import type { CourseListItem } from '../../catalogue/catalogueApi';
import type { InstructorCourse } from '../../instructor/instructorApi';

export function makeCourseListItem(
  overrides: Partial<CourseListItem> = {}
): CourseListItem {
  return {
    id: 'course-1',
    instructorId: 'instr-1',
    title: 'Test Course',
    shortDescription: 'A test course description',
    level: 'Beginner',
    language: 'English',
    price: 500000,
    currency: 'NGN',
    status: 'Published',
    publishedAtUtc: '2026-01-15T00:00:00Z',
    ...overrides,
  };
}

export function makeInstructorCourse(
  overrides: Partial<InstructorCourse> = {}
): InstructorCourse {
  return {
    id: 'course-1',
    instructorId: 'instr-1',
    title: 'My Draft Course',
    shortDescription: null,
    level: 'Beginner',
    language: 'English',
    price: 500000,
    currency: 'NGN',
    status: 'Draft',
    publishedAtUtc: null,
    returnedReason: null,
    ...overrides,
  };
}

export function pagedResult<T>(items: T[], total?: number) {
  return {
    items,
    page: 1,
    pageSize: 50,
    totalCount: total ?? items.length,
  };
}
