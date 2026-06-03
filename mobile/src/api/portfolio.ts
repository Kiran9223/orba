import client from './client';

export interface HoldingWithQuote {
  id: string;
  symbol: string;
  company_name: string | null;
  quantity: number;
  average_cost: number;
  current_price: number;
  market_value: number;
  cost_basis: number;
  unrealized_pnl: number;
  unrealized_pnl_pct: number;
  data_source: string;
  is_delayed: boolean;
  as_of: string;
}

export interface PortfolioSummary {
  total_market_value: number;
  total_cost_basis: number;
  total_unrealized_pnl: number;
  total_unrealized_pnl_pct: number;
  holdings_count: number;
  allocation: { symbol: string; market_value: number; percentage: number }[];
  data_source: string;
  is_delayed: boolean;
  as_of: string;
}

export interface NetWorth {
  portfolio_value: number;
  cash_estimate: number;
  net_worth: number;
  total_unrealized_pnl: number;
  as_of: string;
  is_delayed: boolean;
}

export interface HoldingCreatePayload {
  symbol: string;
  quantity: number;
  price_per_share: number;
  company_name?: string;
  note?: string;
}

export interface ClosedHolding {
  id: string;
  symbol: string;
  company_name: string | null;
  quantity: number;
  average_cost: number;
  deleted_at: string;
  created_at: string;
}

export async function getHoldings(): Promise<HoldingWithQuote[]> {
  const { data } = await client.get<HoldingWithQuote[]>('/api/v1/portfolio/holdings');
  return data;
}

export async function getClosedHoldings(): Promise<ClosedHolding[]> {
  const { data } = await client.get<ClosedHolding[]>('/api/v1/portfolio/holdings/closed');
  return data;
}

export async function getPortfolioSummary(): Promise<PortfolioSummary> {
  const { data } = await client.get<PortfolioSummary>('/api/v1/portfolio/summary');
  return data;
}

export interface PortfolioPerformanceEntry {
  month: number;
  year: number;
  market_value: number;
  cost_basis: number;
}

export interface PortfolioPerformance {
  entries: PortfolioPerformanceEntry[];
  months: number;
  is_delayed: boolean;
  data_source: string;
}

export async function getPortfolioPerformance(
  months = 6,
): Promise<PortfolioPerformance> {
  const { data } = await client.get<PortfolioPerformance>('/api/v1/portfolio/performance', {
    params: { months },
  });
  return data;
}

export async function getNetWorth(): Promise<NetWorth> {
  const { data } = await client.get<NetWorth>('/api/v1/portfolio/net-worth');
  return data;
}

export async function createHolding(payload: HoldingCreatePayload): Promise<void> {
  await client.post('/api/v1/portfolio/holdings', payload);
}

export async function deleteHolding(id: string): Promise<void> {
  await client.delete(`/api/v1/portfolio/holdings/${id}`);
}

export async function getQuote(symbol: string): Promise<{ price: number; is_delayed: boolean }> {
  const { data } = await client.get<{ price: number; is_delayed: boolean }>(
    `/api/v1/market/quote/${encodeURIComponent(symbol)}`,
  );
  return data;
}

export interface HoldingTransaction {
  id: string;
  holding_id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  price_per_share: number;
  total_amount: number;
  traded_at: string;
  note: string | null;
  created_at: string;
}

export interface TradePayload {
  side: 'buy' | 'sell';
  quantity: number;
  price_per_share: number;
  note?: string;
}

export async function addTransaction(
  holdingId: string,
  payload: TradePayload,
): Promise<HoldingTransaction> {
  const { data } = await client.post<HoldingTransaction>(
    `/api/v1/portfolio/holdings/${holdingId}/transactions`,
    payload,
  );
  return data;
}

export async function getTransactions(holdingId: string): Promise<HoldingTransaction[]> {
  const { data } = await client.get<HoldingTransaction[]>(
    `/api/v1/portfolio/holdings/${holdingId}/transactions`,
  );
  return data;
}
