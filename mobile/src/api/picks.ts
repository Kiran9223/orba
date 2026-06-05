import client, { AI_REQUEST_TIMEOUT_MS } from './client';

export interface DailyPickItem {
  symbol: string;
  company_name: string | null;
  sector: string | null;
  rank: number;
  score: number;
  price_at_pick: number | null;
  pe_ratio: number | null;
  momentum_pct: number | null;
  why_summary: string | null;
  rationale: string | null;
  return_since_pick_pct: number | null;
}

export interface DailyPicksResponse {
  pick_date: string;
  picks: DailyPickItem[];
  generated_at: string;
  ai_rationale: boolean;
}

export interface DailyPicksHistoryResponse {
  batches: DailyPicksResponse[];
}

export async function getTodayPicks(): Promise<DailyPicksResponse> {
  const { data } = await client.get<DailyPicksResponse>('/api/v1/picks/today', {
    timeout: AI_REQUEST_TIMEOUT_MS,
  });
  return data;
}

export async function getPicksForDate(pickDate: string): Promise<DailyPicksResponse> {
  const { data } = await client.get<DailyPicksResponse>(`/api/v1/picks/date/${pickDate}`);
  return data;
}

export async function getPicksHistory(days = 30): Promise<DailyPicksHistoryResponse> {
  const { data } = await client.get<DailyPicksHistoryResponse>('/api/v1/picks/history', {
    params: { days },
  });
  return data;
}
