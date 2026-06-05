import client, { AI_REQUEST_TIMEOUT_MS } from './client';

export interface PartnerSummary {
  user_id: string;
  full_name: string;
  email: string;
}

export interface CoupleStatus {
  status: string;
  couple_id: string | null;
  invite_code: string | null;
  invite_expires_at: string | null;
  invite_expired: boolean;
  partner: PartnerSummary | null;
  linked_at: string | null;
  waiting_for_partner: boolean;
}

export interface CoupleInvite {
  couple_id: string;
  invite_code: string;
  status: string;
  invite_expires_at: string | null;
}

export interface PartnerNetWorth {
  user_id: string;
  full_name: string;
  net_worth: number;
  portfolio_value: number;
  cash_estimate: number;
}

export interface SharedNetWorth {
  combined_net_worth: number;
  combined_portfolio: number;
  combined_cash: number;
  partners: PartnerNetWorth[];
}

export interface CoupleScores {
  compatibility_score: number;
  health_score: number;
  compatibility_hint: string;
  health_hint: string;
}

export interface SharedExpense {
  id: string;
  user_id: string;
  owner_name: string;
  amount: number;
  description: string;
  date: string;
  category_name: string | null;
}

export async function getCoupleStatus(): Promise<CoupleStatus> {
  const { data } = await client.get<CoupleStatus>('/api/v1/couple/status');
  return data;
}

export async function createCoupleInvite(): Promise<CoupleInvite> {
  const { data } = await client.post<CoupleInvite>('/api/v1/couple/invite');
  return data;
}

export async function joinCouple(inviteCode: string): Promise<CoupleStatus> {
  const { data } = await client.post<CoupleStatus>('/api/v1/couple/join', {
    invite_code: inviteCode,
  });
  return data;
}

export async function unlinkCouple(): Promise<void> {
  await client.delete('/api/v1/couple/unlink');
}

export async function getSharedNetWorth(): Promise<SharedNetWorth> {
  const { data } = await client.get<SharedNetWorth>('/api/v1/couple/shared-net-worth');
  return data;
}

export async function getCoupleScores(): Promise<CoupleScores> {
  const { data } = await client.get<CoupleScores>('/api/v1/couple/scores');
  return data;
}

export async function getSharedExpenses(
  month: number,
  year: number,
): Promise<SharedExpense[]> {
  const { data } = await client.get<SharedExpense[]>('/api/v1/couple/shared-expenses', {
    params: { month, year },
  });
  return data;
}

export interface SavingsGoal {
  id: string;
  couple_id: string;
  title: string;
  target_amount: number;
  saved_amount: number;
  target_date: string | null;
  status: string;
  progress_percent: number;
  created_by_user_id: string;
  created_by_name: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function getSavingsGoals(): Promise<SavingsGoal[]> {
  const { data } = await client.get<SavingsGoal[]>('/api/v1/couple/savings-goals');
  return data;
}

export async function createSavingsGoal(payload: {
  title: string;
  target_amount: number;
  target_date?: string;
}): Promise<SavingsGoal> {
  const { data } = await client.post<SavingsGoal>('/api/v1/couple/savings-goals', payload);
  return data;
}

export async function contributeToSavingsGoal(
  goalId: string,
  amount: number,
): Promise<SavingsGoal> {
  const { data } = await client.post<SavingsGoal>(
    `/api/v1/couple/savings-goals/${goalId}/contribute`,
    { amount },
  );
  return data;
}

export async function deleteSavingsGoal(goalId: string): Promise<void> {
  await client.delete(`/api/v1/couple/savings-goals/${goalId}`);
}

export interface MoneyDateSection {
  title: string;
  minutes: number;
  intro: string;
  talking_points: string[];
  activity: string | null;
}

export interface MoneyDatePlan {
  id: string;
  couple_id: string;
  month: number;
  year: number;
  title: string;
  estimated_minutes: number;
  sections: MoneyDateSection[];
  closing_note: string;
  used_claude: boolean;
  generated_at: string;
}

export interface MoneyDateStatus {
  month: number;
  year: number;
  has_plan: boolean;
  plan: MoneyDatePlan | null;
  can_generate: boolean;
}

export async function getMoneyDateStatus(
  month?: number,
  year?: number,
): Promise<MoneyDateStatus> {
  const { data } = await client.get<MoneyDateStatus>('/api/v1/couple/money-date', {
    params: { month, year },
  });
  return data;
}

export async function generateMoneyDate(): Promise<MoneyDatePlan> {
  const { data } = await client.post<MoneyDatePlan>(
    '/api/v1/couple/money-date/generate',
    {},
    { timeout: AI_REQUEST_TIMEOUT_MS },
  );
  return data;
}

export interface CoupleMilestone {
  id: string;
  milestone_key: string;
  title: string;
  description: string;
  emoji: string;
  unlocked_at: string;
}

export interface CoupleGuardrail {
  id: string;
  rule_type: 'combined_monthly_spend' | 'shared_monthly_spend';
  rule_label: string;
  threshold_amount: number;
  current_amount: number;
  percent_used: number;
  is_triggered: boolean;
  is_active: boolean;
  created_at: string;
}

/** FastAPI serializes Decimal fields as strings in JSON. */
function normalizeGuardrail(raw: CoupleGuardrail): CoupleGuardrail {
  return {
    ...raw,
    threshold_amount: Number(raw.threshold_amount),
    current_amount: Number(raw.current_amount),
    percent_used: Number(raw.percent_used),
  };
}

export async function getCoupleMilestones(): Promise<CoupleMilestone[]> {
  const { data } = await client.get<CoupleMilestone[]>('/api/v1/couple/milestones');
  return data;
}

export async function getCoupleGuardrails(): Promise<CoupleGuardrail[]> {
  const { data } = await client.get<CoupleGuardrail[]>('/api/v1/couple/guardrails');
  return data.map(normalizeGuardrail);
}

export async function createCoupleGuardrail(payload: {
  rule_type: 'combined_monthly_spend' | 'shared_monthly_spend';
  threshold_amount: number;
  label?: string;
}): Promise<CoupleGuardrail> {
  const { data } = await client.post<CoupleGuardrail>('/api/v1/couple/guardrails', payload);
  return normalizeGuardrail(data);
}

export async function deleteCoupleGuardrail(guardrailId: string): Promise<void> {
  await client.delete(`/api/v1/couple/guardrails/${guardrailId}`);
}
