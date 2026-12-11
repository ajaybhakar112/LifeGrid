import { haversineKm, polylineKm } from './routeUtils';

export const SIM_SPEEDUP = 20; // simulated seconds of travel per real second

export const closureKey = (state) => (state.closures ?? []).map((c) => c.id).join(',');

// Is the saved route still valid for this destination and these conditions?
export function isRouteCurrent(e, state) {
  const r = e?.routeInfo;
  return !!r?.options
    && r.destinationId === e.hospitalId
    && r.closureIds === closureKey(state)
    && r.forced === !!state.forceFallback;
}

function remainingCoords(coords, progress) {
  const end = coords[coords.length - 1];
  if (progress >= 1) return [end, end];
  let target = polylineKm(coords) * progress;
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1];
    const b = coords[i];
    const len = haversineKm(a[0], a[1], b[0], b[1]);
    if (target <= len) {
      const t = len ? target / len : 0;
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...coords.slice(i)];
    }
    target -= len;
  }
  return [end, end];
}

export function remainingRoute(info, progress) {
  if (!progress) return info;
  const etaMin = Math.round(info.etaMin * (1 - progress));
  return {
    ...info,
    coords: remainingCoords(info.coords, progress),
    distanceKm: Math.round(info.distanceKm * (1 - progress) * 10) / 10,
    etaMin,
    baselineEtaMin: info.baselineEtaMin - (info.etaMin - etaMin),
  };
}

// Fixes the ambulance where it is now, before its route or destination changes
export function commitPosition(state, emergencyId) {
  const e = state.emergencies.find((x) => x.id === emergencyId);
  if (!e?.routeInfo || !e.progress) return state;
  const rest = remainingRoute(e.routeInfo, e.progress);
  const [lat, lng] = rest.coords[0];
  const option = {
    ...rest.options[rest.selected],
    coords: rest.coords, distanceKm: rest.distanceKm, etaMin: rest.etaMin,
  };
  return {
    ...state,
    ambulances: state.ambulances.map((a) => (a.id === e.ambulanceId ? { ...a, lat, lng } : a)),
    emergencies: state.emergencies.map((x) =>
      x.id === emergencyId
        ? { ...x, progress: 0, routeInfo: { ...rest, options: [option], selected: 0, blocked: null } }
        : x
    ),
  };
}

// What the screens see: moving ambulances and remaining distance and time
export function toViewState(state) {
  const moving = state.emergencies.filter((e) => e.progress > 0 && e.routeInfo && e.status !== 'arrived');
  if (!moving.length) return state;
  const rest = new Map(moving.map((e) => [e.id, remainingRoute(e.routeInfo, e.progress)]));
  const positions = new Map(moving.map((e) => [e.ambulanceId, rest.get(e.id).coords[0]]));
  return {
    ...state,
    emergencies: state.emergencies.map((e) => (rest.has(e.id) ? { ...e, routeInfo: rest.get(e.id) } : e)),
    ambulances: state.ambulances.map((a) => {
      const p = positions.get(a.id);
      return p ? { ...a, lat: p[0], lng: p[1] } : a;
    }),
  };
}