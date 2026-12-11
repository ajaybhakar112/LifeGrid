import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from 'react-leaflet';

function Fit({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (points.length >= 2) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
    else if (points.length === 1) map.setView(points[0], 13);
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function FamilyMap({ ambulance, hospital, coords, fitKey }) {
  const points = coords?.length
    ? coords
    : [ambulance, hospital].filter(Boolean).map((p) => [p.lat, p.lng]);

  return (
    <MapContainer center={[19.08, 72.96]} zoom={10} className="map" style={{ height: 460 }}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit points={points} fitKey={fitKey} />

      {coords?.length > 0 && <Polyline positions={coords} pathOptions={{ color: '#14b8a6', weight: 6 }} />}

      {hospital && (
        <CircleMarker center={[hospital.lat, hospital.lng]} radius={11}
          pathOptions={{ color: '#101b2d', weight: 3, fillColor: '#14b8a6', fillOpacity: 1 }}>
          <Tooltip permanent direction="top">{hospital.name}</Tooltip>
        </CircleMarker>
      )}

      {ambulance && (
        <CircleMarker center={[ambulance.lat, ambulance.lng]} radius={9}
          pathOptions={{ color: '#fff', weight: 3, fillColor: '#38bdf8', fillOpacity: 1 }}>
          <Tooltip permanent direction="bottom">Ambulance</Tooltip>
        </CircleMarker>
      )}
    </MapContainer>
  );
}