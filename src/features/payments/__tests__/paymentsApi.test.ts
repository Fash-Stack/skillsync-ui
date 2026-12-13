import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getMyInstalments,
  payInstalment,
  startInstalmentPlan,
  type MyInstalmentsResponse,
  type StartInstalmentPlanResponse,
  type PayInstalmentResponse,
} from '../paymentsApi';
import { clearStoredTokens, setStoredTokens } from '../../../shared/auth/tokenStorage';

const START_PLAN_RESPONSE: StartInstalmentPlanResponse = {
  planId: 'plan-1',
  paymentLinkUrl: 'https://pay.example.test/plans/plan-1',
  reference: 'ref-1',
  reusedExistingPlan: false,
  parts: 2,
  firstInstalmentAmount: { amount: 500, currency: 'NGN' },
};

const MY_INSTALMENTS_RESPONSE: MyInstalmentsResponse = {
  plans: [
    {
      planId: 'plan-1',
      courseId: 'course-1',
      totalAmount: 1000,
      currency: 'NGN',
      status: 'Active',
      instalments: [
        {
          number: 1,
          amount: 500,
          currency: 'NGN',
          dueDate: '2026-12-14',
          status: 'Pending',
          paidOn: null,
        },
      ],
    },
  ],
};

const PAY_INSTALMENT_RESPONSE: PayInstalmentResponse = {
  planId: 'plan-1',
  instalmentNumber: 1,
  amount: { amount: 500, currency: 'NGN' },
  paymentLinkUrl: 'https://pay.example.test/plans/plan-1/instalments/1',
  reference: 'ref-pay-1',
};

describe('paymentsApi', () => {
  beforeEach(() => {
    setStoredTokens({ accessToken: 'acc-1', refreshToken: 'ref-1' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearStoredTokens();
  });

  it('startInstalmentPlan posts to /payments/plans with auth', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify(START_PLAN_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await startInstalmentPlan({
      courseId: 'course-1',
      parts: 2,
      firstDueDate: '2026-12-14',
    });

    expect(result).toEqual(START_PLAN_RESPONSE);
    expect(fetchMock).toHaveBeenCalledWith(
      '/payments/plans',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          courseId: 'course-1',
          parts: 2,
          firstDueDate: '2026-12-14',
        }),
      })
    );
    const init = fetchMock.mock.calls[0][1] as RequestInit | undefined;
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer acc-1');
  });

  it('getMyInstalments gets /payments/my-instalments with auth', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify(MY_INSTALMENTS_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getMyInstalments();

    expect(result).toEqual(MY_INSTALMENTS_RESPONSE);
    expect(fetchMock).toHaveBeenCalledWith('/payments/my-instalments', expect.anything());
    const init = fetchMock.mock.calls[0][1] as RequestInit | undefined;
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer acc-1');
  });

  it('payInstalment posts to /payments/plans/{planId}/instalments/{number}/pay with auth', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify(PAY_INSTALMENT_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await payInstalment('plan-1', 1);

    expect(result).toEqual(PAY_INSTALMENT_RESPONSE);
    expect(fetchMock).toHaveBeenCalledWith(
      '/payments/plans/plan-1/instalments/1/pay',
      expect.objectContaining({ method: 'POST' })
    );
    const init = fetchMock.mock.calls[0][1] as RequestInit | undefined;
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer acc-1');
  });
});
