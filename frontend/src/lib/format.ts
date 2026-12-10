export const ARCHIVE_START_YEAR = 2002;

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

export function localInZone(iso: string, timeZone?: string | null): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return fmtDateTime(iso);
  }
}

/** Ethiopia / East Africa Time (EAT, UTC+3) */
export const EAT_TZ = 'Africa/Addis_Ababa';

export function fmtEat(isoOrDate?: string | number | Date | null): string {
  const d =
    isoOrDate == null
      ? new Date()
      : typeof isoOrDate === 'string' || typeof isoOrDate === 'number'
        ? new Date(isoOrDate)
        : isoOrDate;
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleString('en-GB', {
      timeZone: EAT_TZ,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' EAT';
  } catch {
    return d.toISOString();
  }
}

export function fmtEatTime(nowMs?: number): string {
  const d = new Date(nowMs ?? Date.now());
  try {
    return (
      d.toLocaleTimeString('en-GB', {
        timeZone: EAT_TZ,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }) + ' EAT'
    );
  } catch {
    return d.toISOString().slice(11, 19) + ' EAT';
  }
}

export function isLiveEvent(
  e: { status?: string; starts_at: string; ends_at?: string | null },
  nowMs: number
): boolean {
  if (e.status === 'Live') return true;
  const start = new Date(e.starts_at).getTime();
  const end = e.ends_at
    ? new Date(e.ends_at).getTime()
    : start + 2 * 3600 * 1000;
  return start <= nowMs && end >= nowMs;
}
