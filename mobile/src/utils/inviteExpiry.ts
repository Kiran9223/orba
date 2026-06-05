/** Human-readable countdown until invite expiry (e.g. "23h 15m left"). */
export function formatInviteTimeLeft(expiresAt: string | null | undefined): string | null {
  if (!expiresAt) {
    return null;
  }
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) {
    return null;
  }
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) {
    return `${h}h ${m}m left`;
  }
  return `${m}m left`;
}

export function formatInviteExpiredAt(expiresAt: string | null | undefined): string {
  if (!expiresAt) {
    return 'This invite has expired.';
  }
  const d = new Date(expiresAt);
  return `Expired ${d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function isInviteExpired(
  expiresAt: string | null | undefined,
  serverSaysExpired?: boolean,
): boolean {
  if (serverSaysExpired) {
    return true;
  }
  if (!expiresAt) {
    return false;
  }
  return Date.now() >= new Date(expiresAt).getTime();
}
