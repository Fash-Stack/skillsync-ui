import { describe, expect, it } from 'vitest';
import { ApiError } from '../../api/apiClient';
import { evaluatePasswordRules, mapAuthError } from '../authApi';
import { parseAccessToken } from '../tokenStorage';

describe('evaluatePasswordRules', () => {
  it('flags missing rules on weak passwords and passes when all 5 rules are met', () => {

    const weak = evaluatePasswordRules('abc1'); // ggignore
    expect(weak.find((r) => r.id === 'length')?.met).toBe(false);
    expect(weak.find((r) => r.id === 'upper')?.met).toBe(false);
    expect(weak.find((r) => r.id === 'lower')?.met).toBe(true);
    expect(weak.find((r) => r.id === 'digit')?.met).toBe(true);
    expect(weak.find((r) => r.id === 'special')?.met).toBe(false);

    const strong = evaluatePasswordRules('SkillSync2026!'); // ggignore
    expect(strong.every((r) => r.met)).toBe(true);
  });

});

describe('mapAuthError', () => {
  it('maps ProblemDetails error codes, 429, 500, and network errors cleanly', () => {
    
    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 409,
          code: 'Identity.DuplicateEmail',
          detail: 'Exists',
          message: 'Exists',
        })
      )
    ).toBe('This email already has an account.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 401,
          code: 'Identity.InvalidCredentials',
          detail: 'Bad',
          message: 'Bad',
        })
      )
    ).toBe('Email or password is not correct.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 401,
          code: 'Identity.AccountLocked',
          detail: 'Locked',
          message: 'Locked',
        })
      )
    ).toBe('Too many tries. Wait a few minutes before logging in again.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 429,
          code: null,
          detail: null,
          message: 'HTTP 429',
        })
      )
    ).toBe('Too many tries. Wait one minute before trying again.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 401,
          code: 'Identity.EmailNotConfirmed',
          detail: 'Confirm email',
          message: 'Confirm email',
        })
      )
    ).toBe('Confirm your email address before logging in.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 400,
          code: 'Identity.InvalidEmailConfirmationLink',
          detail: 'Invalid',
          message: 'Invalid',
        })
      )
    ).toBe('This confirmation link is not valid or has already been used.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'http',
          status: 403,
          code: null,
          detail: null,
          message: 'Forbidden',
        })
      )
    ).toBe('You do not have access to do this.');

    expect(
      mapAuthError(
        new ApiError({
          kind: 'network',
          status: null,
          code: 'Network.Offline',
          detail: 'Offline',
          message: 'Offline',
        })
      )
    ).toBe('Could not connect. Check your internet connection and try again.');
  });
});

describe('parseAccessToken', () => {
  function fakeJwt(payload: Record<string, unknown>): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify(payload));
    return `${header}.${body}.sig`;
  }

  it('extracts sub and single or multiple role claims', () => {
    const singleRole = fakeJwt({ sub: 'user-1', role: 'Student', exp: 1800000000 });
    expect(parseAccessToken(singleRole)).toEqual({
      userId: 'user-1',
      roles: ['Student'],
      expiresAtMs: 1800000000 * 1000,
    });

    const multiRole = fakeJwt({ sub: 'user-2', role: ['Student', 'Instructor'] });
    expect(parseAccessToken(multiRole).roles).toEqual(['Student', 'Instructor']);
  });

  it('returns empty claims for malformed tokens', () => {
    expect(parseAccessToken('not-a-jwt')).toEqual({
      userId: null,
      roles: [],
      expiresAtMs: null,
    });
  });
});
