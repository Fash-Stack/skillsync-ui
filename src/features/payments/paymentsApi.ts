import { apiRequest } from '../../shared/api/apiClient';

export interface Money {
  amount: number;
  currency: string;
}

export interface StartInstalmentPlanRequest {
  courseId: string;
  parts: number;
  firstDueDate: string;
}

export interface StartInstalmentPlanResponse {
  planId: string;
  paymentLinkUrl: string;
  reference: string;
  reusedExistingPlan: boolean;
  parts: number;
  firstInstalmentAmount: Money;
}

export interface InstalmentSummary {
  number: number;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
  paidOn: string | null;
}

export interface InstalmentPlanSummary {
  planId: string;
  courseId: string;
  totalAmount: number;
  currency: string;
  status: string;
  instalments: InstalmentSummary[];
}

export interface MyInstalmentsResponse {
  plans: InstalmentPlanSummary[];
}

export interface PayInstalmentResponse {
  planId: string;
  instalmentNumber: number;
  amount: Money;
  paymentLinkUrl: string;
  reference: string;
}

const AUTH = { auth: true } as const;

export function startInstalmentPlan(
  input: StartInstalmentPlanRequest
): Promise<StartInstalmentPlanResponse> {
  return apiRequest<StartInstalmentPlanResponse>('/payments/plans', {
    method: 'POST',
    body: input,
    ...AUTH,
  });
}

export function getMyInstalments(): Promise<MyInstalmentsResponse> {
  return apiRequest<MyInstalmentsResponse>('/payments/my-instalments', AUTH);
}

export function payInstalment(
  planId: string,
  instalmentNumber: number
): Promise<PayInstalmentResponse> {
  return apiRequest<PayInstalmentResponse>(
    `/payments/plans/${planId}/instalments/${instalmentNumber}/pay`,
    {
      method: 'POST',
      ...AUTH,
    }
  );
}
