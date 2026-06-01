import axios from 'axios';

export function getApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(err)) {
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
