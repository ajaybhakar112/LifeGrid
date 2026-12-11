// Simulated peak-hour multiplier applied to OSRM free-flow travel time. Edit to taste.
export const SIM_CONGESTION_FACTOR = 1.4;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Rough estimate only: straight-line distance scaled for road winding, at an assumed urban speed.
export function estimateRoadKm(straightKm) {
  return straightKm * 1.35;
}

export function estimateEtaMinutes(roadKm, avgSpeedKmh = 28) {
  return Math.max(1, Math.round((roadKm / avgSpeedKmh) * 60));
}

// Length of a [lat, lng] polyline in km
export function polylineKm(coords) {
  let km = 0;
  for (let i = 1; i < coords.length; i++) {
    km += haversineKm(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
  }
  return km;
}

// Distance in metres from point p to segment a-b (all [lat, lng]), using a local flat approximation
export function pointToSegmentM(p, a, b) {
  const kLat = 111320;
  const kLng = 111320 * Math.cos((p[0] * Math.PI) / 180);
  const ax = (a[1] - p[1]) * kLng, ay = (a[0] - p[0]) * kLat;
  const bx = (b[1] - p[1]) * kLng, by = (b[0] - p[0]) * kLat;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Does the route pass within radiusM of center ({ lat, lng })?
export function routeHitsCircle(coords, center, radiusM) {
  const p = [center.lat, center.lng];
  for (let i = 1; i < coords.length; i++) {
    if (pointToSegmentM(p, coords[i - 1], coords[i]) <= radiusM) return true;
  }
  return false;
}

// Keeps stored/cached routes small
export function downsample(coords, max = 150) {
  if (coords.length <= max) return coords;
  const step = Math.ceil(coords.length / max);
  const out = coords.filter((_, i) => i % step === 0);
  const last = coords[coords.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}