/**
 * Helpers for global fixture time display (server-side optional use).
 */
function toIso(date = new Date()) {
  return new Date(date).toISOString();
}

function isLiveWindow(startsAt, endsAt, now = new Date()) {
  const start = new Date(startsAt).getTime();
  const end = endsAt
    ? new Date(endsAt).getTime()
    : start + 2 * 60 * 60 * 1000;
  const t = now.getTime();
  return t >= start && t <= end;
}

module.exports = { toIso, isLiveWindow };
