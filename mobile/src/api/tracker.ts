import client from './client';

// ─── Category ────────────────────────────────────────────────────────────────

export interface CategoryResponse {
  id: string;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
  user_id: string | null;
}

export async function getCategories(): Promise<CategoryResponse[]> {
  const { data } = await client.get<CategoryResponse[]>('/api/v1/categories');
  return data;
}

export async function createCategory(payload: {
  name: string;
  icon: string;
  color: string;
}): Promise<CategoryResponse> {
  const { data } = await client.post<CategoryResponse>('/api/v1/categories', payload);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  await client.delete(`/api/v1/categories/${id}`);
}

// ─── Expense ─────────────────────────────────────────────────────────────────

export interface ExpenseResponse {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  description: string;
  date: string;
  note: string | null;
  is_recurring: boolean;
  ai_categorized: boolean;
}

export interface ExpenseCreate {
  amount: number;
  description: string;
  date: string;
  category_id?: string;
  note?: string;
  share_with_partner?: boolean;
}

export async function createExpense(data: ExpenseCreate): Promise<ExpenseResponse> {
  const { data: res } = await client.post<ExpenseResponse>('/api/v1/expenses', data);
  return res;
}

export async function getExpenses(
  month: number,
  year: number,
  categoryId?: string,
): Promise<ExpenseResponse[]> {
  const { data } = await client.get<ExpenseResponse[]>('/api/v1/expenses', {
    params: { month, year, ...(categoryId ? { category_id: categoryId } : {}) },
  });
  return data;
}

export async function updateExpense(
  id: string,
  payload: Partial<ExpenseCreate>,
): Promise<ExpenseResponse> {
  const { data } = await client.put<ExpenseResponse>(`/api/v1/expenses/${id}`, payload);
  return data;
}

export async function deleteExpense(id: string): Promise<void> {
  await client.delete(`/api/v1/expenses/${id}`);
}

export async function detectRecurring(): Promise<ExpenseResponse[]> {
  const { data } = await client.post<ExpenseResponse[]>('/api/v1/expenses/detect-recurring');
  return data;
}

// ─── Income ──────────────────────────────────────────────────────────────────

export interface IncomeResponse {
  id: string;
  user_id: string;
  amount: number;
  source: string;
  date: string;
  note: string | null;
}

export interface IncomeCreate {
  amount: number;
  source: string;
  date: string;
  note?: string;
}

export async function createIncome(data: IncomeCreate): Promise<IncomeResponse> {
  const { data: res } = await client.post<IncomeResponse>('/api/v1/income', data);
  return res;
}

export async function getIncome(month: number, year: number): Promise<IncomeResponse[]> {
  const { data } = await client.get<IncomeResponse[]>('/api/v1/income', {
    params: { month, year },
  });
  return data;
}

export async function deleteIncome(id: string): Promise<void> {
  await client.delete(`/api/v1/income/${id}`);
}

// ─── Budget ──────────────────────────────────────────────────────────────────

export interface BudgetResponse {
  id: string;
  user_id: string;
  category_id: string;
  amount_limit: number;
  period: string;
}

export interface BudgetCreate {
  category_id: string;
  amount_limit: number;
  period: string;
}

export interface BudgetStatusResponse {
  id: string;
  category_id: string;
  category_name: string;
  category_icon: string;
  category_color: string;
  amount_limit: number;
  amount_spent: number;
  percentage_used: number;
  is_over_budget: boolean;
}

export async function createBudget(data: BudgetCreate): Promise<BudgetResponse> {
  const { data: res } = await client.post<BudgetResponse>('/api/v1/budgets', data);
  return res;
}

export async function getBudgetStatus(
  month: number,
  year: number,
): Promise<BudgetStatusResponse[]> {
  const { data } = await client.get<BudgetStatusResponse[]>('/api/v1/budgets/status', {
    params: { month, year },
  });
  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  await client.delete(`/api/v1/budgets/${id}`);
}

// ─── Summary ─────────────────────────────────────────────────────────────────

export interface CategoryBreakdown {
  category_id: string | null;
  category_name: string;
  category_icon: string;
  category_color: string;
  total: number;
}

export interface MonthlySummaryResponse {
  month: number;
  year: number;
  total_spent: number;
  total_income: number;
  net_cashflow: number;
  net: number;
  vs_last_month_pct: number;
  by_category: CategoryBreakdown[];
}

export interface CashflowEntryResponse {
  month: number;
  year: number;
  income: number;
  spent: number;
  net: number;
}

export async function getMonthlySummary(
  month: number,
  year: number,
): Promise<MonthlySummaryResponse> {
  const { data } = await client.get<MonthlySummaryResponse>('/api/v1/summary/monthly', {
    params: { month, year },
  });
  return data;
}

export async function getCashflowTrend(
  months = 6,
  month?: number,
  year?: number,
): Promise<CashflowEntryResponse[]> {
  const { data } = await client.get<CashflowEntryResponse[]>('/api/v1/summary/cashflow', {
    params: {
      months,
      ...(month != null ? { month } : {}),
      ...(year != null ? { year } : {}),
    },
  });
  return data;
}
