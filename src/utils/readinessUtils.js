export const STALE_AFTER_MIN = 60;

export function ageInMinutes(iso, now = Date.now()) {
  if (!iso) return null;
  return Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
}

export function formatAge(iso, now = Date.now()) {
  const m = ageInMinutes(iso, now);
  if (m === null) return 'No update';
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)} h ${m % 60} min ago`;
}

export function getFreshness(iso, now = Date.now()) {
  const m = ageInMinutes(iso, now);
  if (m === null) return { level: 'none', label: 'No data' };
  if (m <= 15) return { level: 'fresh', label: 'Fresh' };
  if (m <= STALE_AFTER_MIN) return { level: 'aging', label: 'Aging' };
  return { level: 'stale', label: 'Stale' };
}

// Data confidence only. Clinical suitability is judged separately in hospitalMatching.js
export function getReadiness(h, now = Date.now()) {
  if (h.dataSource === 'UNKNOWN') return { key: 'unknown', label: 'Unknown', tone: 'neutral' };
  if (getFreshness(h.lastUpdated, now).level === 'stale') {
    return { key: 'verify', label: 'Verify by phone', tone: 'warning' };
  }
  if (h.icuAvailable === 0 || h.ed.available === 0) {
    return { key: 'limited', label: 'Limited', tone: 'danger' };
  }
  return { key: 'ready', label: 'Ready', tone: 'success' };
}