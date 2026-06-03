const PALETTE = [
  '#44CC88',
  '#7C6FF7',
  '#FFB830',
  '#3FEFCF',
  '#FF6B6B',
  '#E879F9',
  '#FF8C42',
  '#F5C842',
];

/** Stable color per ticker for charts and chips. */
export function holdingColor(symbol: string): string {
  let hash = 0;
  for (let i = 0; i < symbol.length; i++) {
    hash = (hash + symbol.charCodeAt(i) * (i + 1)) % 997;
  }
  return PALETTE[hash % PALETTE.length];
}
