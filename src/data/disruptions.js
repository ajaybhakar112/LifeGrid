// ILLUSTRATIVE advisory zones for the demo. They are NOT real flood or traffic data.
// They only flag routes that pass through them. They do not change routing or ETA.
export const ADVISORY_ZONES = [
  { id: 'Z1', kind: 'waterlogging', label: 'Low-lying stretch near Sion', lat: 19.0505, lng: 72.872, radiusM: 800 },
  { id: 'Z2', kind: 'waterlogging', label: 'Andheri subway area', lat: 19.118, lng: 72.847, radiusM: 500 },
  { id: 'Z3', kind: 'congestion', label: 'Kurla junction', lat: 19.0728, lng: 72.8826, radiusM: 800 },
  { id: 'Z4', kind: 'congestion', label: 'Creek bridge approach near Vashi', lat: 19.0655, lng: 72.999, radiusM: 700 },
  { id: 'Z5', kind: 'waterlogging', label: 'Dadar low-lying junction', lat: 19.005, lng: 72.842, radiusM: 600 },
];

export const ZONE_KIND_LABEL = { waterlogging: 'Waterlogging-prone', congestion: 'Peak-hour congestion' };

export const CLOSURE_RADIUS_M = 350;