import { ApiError } from '../../shared/api/apiClient';

export interface RequestErrorCopy {
  title: string;
  message: string;
}

export type CourseFormField =
  | 'title'
  | 'shortDescription'
  | 'price'
  | 'currency'
  | 'level'
  | 'language';

export function describeRequestError(
  error: unknown,
  fallbackTitle: string
): RequestErrorCopy {
  if (!(error instanceof ApiError)) {
    return {
      title: fallbackTitle,
      message: 'Something went wrong. Please try again.',
    };
  }

  if (error.kind === 'network' || error.kind === 'timeout') {
    return {
      title: 'Could not connect',
      message: 'Check your internet connection and try again.',
    };
  }

  if (error.status === 401) {
    return {
      title: 'Please log in again',
      message: error.detail || 'Your session has ended. Log in to continue.',
    };
  }

  if (error.status === 403) {
    return {
      title: 'You do not have access',
      message: error.detail || 'You do not have access to do this.',
    };
  }

  if (error.status === 404) {
    return {
      title: 'Not found',
      message: error.detail || 'The requested item could not be found.',
    };
  }

  if (error.status === 409) {
    return {
      title: 'The server refused this change',
      message:
        error.detail ||
        'The course changed or is no longer editable. Reload it and try again.',
    };
  }

  if (error.status === 400) {
    return {
      title: 'Check your entries',
      message: error.detail || 'Some of the values are not valid.',
    };
  }

  if (error.status === 429) {
    return {
      title: 'Too many requests',
      message: error.detail || 'Too many tries. Wait a minute before trying again.',
    };
  }

  if (error.status !== null && error.status >= 500) {
    return {
      title: 'Something went wrong',
      message: 'Something went wrong on our side. Please try again.',
    };
  }

  return {
    title: fallbackTitle,
    message: error.detail || 'Could not complete your request. Please try again.',
  };
}

export function fieldFromErrorCode(code: string | null): CourseFormField | null {
  switch (code) {
    case 'Catalogue.InvalidTitle':
      return 'title';
    case 'Catalogue.InvalidDescription':
      return 'shortDescription';
    case 'Catalogue.InvalidPrice':
      return 'price';
    case 'Catalogue.InvalidCurrency':
      return 'currency';
    case 'Catalogue.InvalidLevel':
      return 'level';
    case 'Catalogue.InvalidLanguage':
      return 'language';
    default:
      return null;
  }
}
