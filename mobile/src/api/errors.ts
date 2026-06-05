import axios from 'axios';

/** True when axios gave up waiting (common on Claude / screener calls). */
export function isTimeoutError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) {
    return false;
  }
  return (
    err.code === 'ECONNABORTED' ||
    err.message.toLowerCase().includes('timeout') ||
    err.message.toLowerCase().includes('aborted')
  );
}

export function getApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(err)) {
    if (isTimeoutError(err)) {
      return (
        'This is taking longer than usual (AI or screener still running). ' +
        'Wait a few seconds, then pull to refresh or open the screen again.'
      );
    }
    if (!err.response) {
      return 'Cannot reach the server. Check EXPO_PUBLIC_API_URL and that the backend is running.';
    }
    const detail = err.response.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((d) => d.msg ?? String(d)).join(', ');
    }
    if (err.response.status === 401) return 'Session expired. Please sign in again.';
  }
  return fallback;
}
