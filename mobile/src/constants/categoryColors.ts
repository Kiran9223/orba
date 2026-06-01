/**
 * Default category colors — must match backend migration 0003_unique_category_colors.
 * Charts and chips use API `color` from the database; this map is for reference/fallback.
 */
export const DEFAULT_CATEGORY_COLORS: Record<string, string> = {
  Groceries: '#44CC88',
  Dining: '#FFB830',
  Transport: '#FF8C42',
  Entertainment: '#A78BFA',
  Health: '#FF6B6B',
  Shopping: '#E879F9',
  Utilities: '#3FEFCF',
  Travel: '#5B9EFF',
  Education: '#7CDB6F',
  Other: '#6B6E88',
};

export function categoryColor(name: string, apiColor?: string): string {
  return apiColor ?? DEFAULT_CATEGORY_COLORS[name] ?? '#6B6E88';
}
