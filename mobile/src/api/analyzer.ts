import client, { AI_REQUEST_TIMEOUT_MS } from './client';
import { getQuote } from './portfolio';

export type ChartRange = '1d' | '1w' | '1m' | '1y';

export interface TickerSearchResult {
  symbol: string;
  name: string | null;
}

export interface PriceBar {
  timestamp: string;
  close: number;
}

export interface ChartResponse {
  symbol: string;
  range: ChartRange;
  bars: PriceBar[];
  data_source: string;
  is_delayed: boolean;
}

export interface Fundamentals {
  symbol: string;
  company_name: string | null;
  quote_type: string | null;
  sector: string | null;
  market_cap: number | null;
  pe_ratio: number | null;
  eps: number | null;
  dividend_yield: number | null;
  fifty_two_week_high: number | null;
  fifty_two_week_low: number | null;
  data_source: string;
}

export interface SentimentHeadline {
  title: string;
  label: string;
  score: number;
}

export interface SentimentResponse {
  symbol: string;
  overall_label: string;
  overall_score: number;
  headlines: SentimentHeadline[];
  data_source: string;
  model: string;
}

export interface DeepAnalysis {
  symbol: string;
  analysis: string;
  cached: boolean;
  generated_at: string;
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  company_name: string | null;
  created_at: string;
}

export async function searchTickers(q: string): Promise<TickerSearchResult[]> {
  const { data } = await client.get<TickerSearchResult[]>('/api/v1/analyzer/search', {
    params: { q, limit: 10 },
  });
  return data;
}

export { getQuote };

export async function getChart(symbol: string, range: ChartRange): Promise<ChartResponse> {
  const { data } = await client.get<ChartResponse>(
    `/api/v1/analyzer/${encodeURIComponent(symbol)}/chart`,
    { params: { range } },
  );
  return data;
}

export async function getFundamentals(symbol: string): Promise<Fundamentals> {
  const { data } = await client.get<Fundamentals>(
    `/api/v1/analyzer/${encodeURIComponent(symbol)}/fundamentals`,
  );
  return data;
}

export async function getSentiment(symbol: string): Promise<SentimentResponse> {
  const { data } = await client.get<SentimentResponse>(
    `/api/v1/analyzer/${encodeURIComponent(symbol)}/sentiment`,
  );
  return data;
}

export async function getDeepAnalysis(symbol: string): Promise<DeepAnalysis> {
  const { data } = await client.post<DeepAnalysis>(
    `/api/v1/analyzer/${encodeURIComponent(symbol)}/analyze`,
    {},
    { timeout: AI_REQUEST_TIMEOUT_MS },
  );
  return data;
}

export async function getWatchlist(): Promise<WatchlistItem[]> {
  const { data } = await client.get<WatchlistItem[]>('/api/v1/analyzer/watchlist');
  return data;
}

export async function addToWatchlist(symbol: string, companyName?: string): Promise<void> {
  await client.post('/api/v1/analyzer/watchlist', {
    symbol,
    company_name: companyName ?? undefined,
  });
}

export async function removeFromWatchlist(id: string): Promise<void> {
  await client.delete(`/api/v1/analyzer/watchlist/${id}`);
}
