import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from 'react-leaflet';
import { getReadiness } from '../../utils/readinessUtils';

const MUMBAI_CENTER = [19.08, 72.96];
const READINESS_COLOR = { ready: '#22c55e', limited: '#ef4444', verify: '#f59e0b', unknown: '#64748b' };

export default function MapView({ hospitals, ambulances, emergencies, now, height = 420 }) {
  const byId = Object.fromEntries(hospitals.map((h) => [h.id, h]));
  const ambById = Object.fromEntries(ambulances.map((a) => [a.id, a]));

  return (
    <MapContainer center={MUMBAI_CENTER} zoom={10} className="map" style={{ height }} scrollWheelZoom>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Provisional straight-line links. Real routes arrive in the Live Map step. */}
      {emergencies
        .filter((e) => e.hospitalId && byId[e.hospitalId] && ambById[e.ambulanceId])
        .map((e) => (
          <Polyline
            key={`line-${e.id}`}
            positions={[
              [ambById[e.ambulanceId].lat, ambById[e.ambulanceId].lng],
              [byId[e.hospitalId].lat, byId[e.hospitalId].lng],
            ]}
            pathOptions={{ color: '#38bdf8', weight: 3, dashArray: '6 8' }}
          />
        ))}

      {hospitals.map((h) => {
        const color = READINESS_COLOR[getReadiness(h, now).key];
        return (
          <CircleMarker key={h.id} center={[h.lat, h.lng]} radius={9}
            pathOptions={{ color: '#101b2d', weight: 2, fillColor: color, fillOpacity: 0.95 }}>
            <Tooltip>{h.name} · {getReadiness(h, now).label}</Tooltip>
          </CircleMarker>
        );
      })}

      {ambulances.map((a) => (
        <CircleMarker key={a.id} center={[a.lat, a.lng]} radius={6}
          pathOptions={{ color: '#fff', weight: 2, fillColor: '#38bdf8', fillOpacity: 1 }}>
          <Tooltip>{a.id} · {a.status}</Tooltip>
        </CircleMarker>
      ))}

      {emergencies.map((e) => (
        <CircleMarker key={e.id} center={[e.lat, e.lng]} radius={8}
          pathOptions={{ color: '#ef4444', weight: 3, fillColor: '#ef4444', fillOpacity: 0.25 }}>
          <Tooltip>{e.id} · {e.locationLabel}</Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}