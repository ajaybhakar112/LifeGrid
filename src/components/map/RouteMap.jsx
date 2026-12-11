import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Circle, Polyline, Tooltip, useMap } from 'react-leaflet';
import { getReadiness } from '../../utils/readinessUtils';
import { ZONE_KIND_LABEL } from '../../data/disruptions';

const CENTER = [19.08, 72.96];
const READINESS_COLOR = { ready: '#22c55e', limited: '#ef4444', verify: '#f59e0b', unknown: '#64748b' };

function FitTo({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (points.length >= 2) map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 14 });
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function RouteMap({
  hospitals, ambulances, emergencies, now, focusAmbulanceId, destinationId, selectedHospitalId,
  onHospitalClick, routes, selectedIdx, onSelectRoute, blocked, closures, zones,
  fitPoints, fitKey, height = 580,
}) {
  const chosen = routes[selectedIdx];

  return (
    <MapContainer center={CENTER} zoom={10} className="map" style={{ height }} scrollWheelZoom>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitTo points={fitPoints} fitKey={fitKey} />

      {zones.map((z) => (
        <Circle
          key={z.id} center={[z.lat, z.lng]} radius={z.radiusM}
          pathOptions={{ color: '#f59e0b', weight: 1, fillColor: '#f59e0b', fillOpacity: 0.15, dashArray: '4 4' }}
        >
          <Tooltip sticky>{ZONE_KIND_LABEL[z.kind]}: {z.label} (simulated advisory)</Tooltip>
        </Circle>
      ))}

      {blocked && (
        <Polyline positions={blocked.coords} pathOptions={{ color: '#ef4444', weight: 4, dashArray: '8 8', opacity: 0.85 }}>
          <Tooltip sticky>Original route, blocked by simulated closure</Tooltip>
        </Polyline>
      )}

      {routes.map((r, i) =>
        i === selectedIdx ? null : (
          <Polyline
            key={r.id} positions={r.coords}
            pathOptions={{ color: '#64748b', weight: 5, opacity: 0.7 }}
            eventHandlers={{ click: () => onSelectRoute(i) }}
          >
            <Tooltip sticky>{r.label}: {r.distanceKm} km, {r.etaMin} min. Click to select.</Tooltip>
          </Polyline>
        )
      )}

      {chosen && (
        <>
          <Polyline positions={chosen.coords} pathOptions={{ color: '#ffffff', weight: 10, opacity: 0.9 }} />
          <Polyline positions={chosen.coords} pathOptions={{ color: '#14b8a6', weight: 6 }} />
        </>
      )}

      {closures.map((c) => (
        <Circle
          key={c.id} center={[c.lat, c.lng]} radius={c.radiusM}
          pathOptions={{ color: '#ef4444', weight: 2, fillColor: '#ef4444', fillOpacity: 0.25 }}
        >
          <Tooltip sticky>{c.label}</Tooltip>
        </Circle>
      ))}

      {hospitals.map((h) => {
        const r = getReadiness(h, now);
        const isDest = h.id === destinationId;
        const isPicked = h.id === selectedHospitalId;
        return (
          <CircleMarker
            key={h.id} center={[h.lat, h.lng]} radius={isDest || isPicked ? 12 : 9}
            pathOptions={{
              color: isDest ? '#14b8a6' : '#101b2d', weight: isDest || isPicked ? 4 : 2,
              fillColor: READINESS_COLOR[r.key], fillOpacity: 0.95,
            }}
            eventHandlers={{ click: () => onHospitalClick(h.id) }}
          >
            <Tooltip>{h.name} · {r.label}{isDest ? ' · destination' : ''}</Tooltip>
          </CircleMarker>
        );
      })}

      {ambulances.map((a) => (
        <CircleMarker
          key={a.id} center={[a.lat, a.lng]} radius={a.id === focusAmbulanceId ? 9 : 6}
          pathOptions={{ color: '#fff', weight: 2, fillColor: '#38bdf8', fillOpacity: 1 }}
        >
          <Tooltip>{a.id} · {a.status}</Tooltip>
        </CircleMarker>
      ))}

      {emergencies.map((e) => (
        <CircleMarker
          key={e.id} center={[e.lat, e.lng]} radius={8}
          pathOptions={{ color: '#ef4444', weight: 3, fillColor: '#ef4444', fillOpacity: 0.25 }}
        >
          <Tooltip>{e.id} · {e.locationLabel}</Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}