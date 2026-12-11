import {
  SIM_CONGESTION_FACTOR, estimateEtaMinutes, estimateRoadKm, polylineKm, routeHitsCircle,
} from '../utils/routeUtils';

// Public OSRM demo server: fine for a prototype, no uptime guarantee, not for production.
// It returns routes on OpenStreetMap roads with FREE-FLOW times. It has no live traffic.
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const NO_DETOUR_PENALTY_MIN = 12; // simulated delay when a closure cannot be avoided

let seq = 0;
const round1 = (n) => Math.round(n * 10) / 10;

function toRoute(r) {
  const freeFlowMin = r.duration / 60;
  return {
    id: `R${++seq}`,
    coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceKm: round1(r.distance / 1000),
    freeFlowMin: Math.round(freeFlowMin),
    etaMin: Math.max(1, Math.round(freeFlowMin * SIM_CONGESTION_FACTOR)),
    penaltyMin: 0,
  };
}

async function fetchOsrm(points, { alternatives = true, timeoutMs = 7000 } = {}) {
  const path = points.map((p) => `${p.lng},${p.lat}`).join(';');
  const url = `${OSRM_BASE}/${path}?overview=full&geometries=geojson&alternatives=${alternatives}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Routing service returned HTTP ${res.status}`);
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes?.length) throw new Error(data.code || 'No route found');
    return data.routes.map(toRoute);
  } finally {
    clearTimeout(timer);
  }
}

// OSRM's public API cannot exclude a point, so try routes via waypoints pushed to either side of the closure
async function fetchDetours(origin, dest, closure, isOpen) {
  const dLat = dest.lat - origin.lat;
  const dLng = dest.lng - origin.lng;
  const len = Math.hypot(dLat, dLng) || 1;
  const perp = [-dLng / len, dLat / len];
  const found = [];
  for (const offset of [0.02, 0.045]) {
    const vias = [1, -1].map((s) => ({
      lat: closure.lat + perp[0] * offset * s,
      lng: closure.lng + perp[1] * offset * s,
    }));
    const settled = await Promise.allSettled(
      vias.map((v) => fetchOsrm([origin, v, dest], { alternatives: false }))
    );
    settled.forEach((s) => { if (s.status === 'fulfilled') found.push(...s.value); });
    if (found.some(isOpen)) break;
  }
  return found;
}

// ---------- Fallback when the routing service is unavailable ----------
function bentPath(a, b, bend, steps = 28) {
  const mid = [(a.lat + b.lat) / 2, (a.lng + b.lng) / 2];
  const dLat = b.lat - a.lat;
  const dLng = b.lng - a.lng;
  const ctrl = [mid[0] - dLng * bend, mid[1] + dLat * bend];
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push([
      u * u * a.lat + 2 * u * t * ctrl[0] + t * t * b.lat,
      u * u * a.lng + 2 * u * t * ctrl[1] + t * t * b.lng,
    ]);
  }
  return pts;
}

function fallbackRoute(a, b, bend, label) {
  const coords = bentPath(a, b, bend);
  const km = round1(estimateRoadKm(polylineKm(coords)));
  return {
    id: `F${++seq}`, coords, distanceKm: km, freeFlowMin: null,
    etaMin: estimateEtaMinutes(km), penaltyMin: 0, label,
  };
}

function planFallback(origin, dest, closures, error) {
  const isOpen = (r) => !closures.some((c) => routeHitsCircle(r.coords, c, c.radiusM));
  const direct = fallbackRoute(origin, dest, 0, 'Estimated direct path');
  const base = { source: 'FALLBACK', baseline: direct, error };

  if (isOpen(direct)) return { ...base, routes: [direct], blocked: null, detourFound: true };

  const detours = [0.35, -0.35, 0.6, -0.6]
    .map((b) => fallbackRoute(origin, dest, b, 'Estimated detour'))
    .filter(isOpen)
    .sort((a, b) => a.etaMin - b.etaMin);
  if (detours.length) return { ...base, routes: [detours[0]], blocked: direct, detourFound: true };

  const penalised = { ...direct, penaltyMin: NO_DETOUR_PENALTY_MIN, etaMin: direct.etaMin + NO_DETOUR_PENALTY_MIN };
  return { ...base, routes: [penalised], blocked: direct, detourFound: false };
}

// ---------- Main entry ----------
export async function planRoute(origin, dest, closures = [], { forceFallback = false } = {}) {
  let osrm = null;
  let error = null;

  if (forceFallback) {
    error = 'Routing service failure simulated';
  } else {
    try {
      osrm = await fetchOsrm([origin, dest]);
    } catch (e) {
      error = e.name === 'AbortError' ? 'Routing service timed out' : e.message;
    }
  }
  if (!osrm) return planFallback(origin, dest, closures, error);

  const isOpen = (r) => !closures.some((c) => routeHitsCircle(r.coords, c, c.radiusM));
  const baseline = osrm[0];
  const blocked = isOpen(baseline) ? null : baseline;

  let candidates = osrm.filter(isOpen);
  if (closures.length && !candidates.length) {
    const detours = await fetchDetours(origin, dest, closures[0], isOpen);
    candidates = detours.filter(isOpen);
  }

  let detourFound = true;
  if (closures.length && !candidates.length) {
    detourFound = false;
    candidates = osrm.map((r) => ({ ...r, penaltyMin: NO_DETOUR_PENALTY_MIN, etaMin: r.etaMin + NO_DETOUR_PENALTY_MIN }));
  }

  const seen = new Set();
  const routes = candidates
    .sort((a, b) => a.etaMin - b.etaMin)
    .filter((r) => {
      const k = `${r.distanceKm}|${r.etaMin}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 3)
    .map((r, i) => ({
      ...r,
      label: i === 0 ? (closures.length ? 'Fastest open route' : 'Fastest route') : `Alternative ${i}`,
    }));

  return { source: 'OSRM', routes, baseline, blocked, detourFound, error: null };
}