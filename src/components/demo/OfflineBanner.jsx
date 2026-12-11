import { WifiOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACTIVE_STATUSES } from '../../data/emergencies';
import { formatAge } from '../../utils/readinessUtils';

const LABELS = {
  SEND_PRE_ALERT: 'Pre-alert', HOSPITAL_ACCEPT: 'Hospital acceptance', HOSPITAL_REJECT: 'Hospital rejection',
  UPDATE_HOSPITAL: 'Availability update', MARK_PREPARING: 'Team preparing', MARK_ARRIVED: 'Arrival',
  TRIGGER_ROAD_CLOSURE: 'Road closure', CLEAR_ROAD_CLOSURE: 'Closure cleared',
};

export default function OfflineBanner() {
  const { state, now } = useApp();
  if (!state.offline) return null;
  const queue = state.queue ?? [];
  const missions = state.emergencies.filter((e) => ACTIVE_STATUSES.includes(e.status) && e.hospitalId);

  return (
    <div className="offline">
      <strong><WifiOff size={15} /> Network lost (simulated). Showing last known information.</strong>
      {missions.map((e) => {
        const h = state.hospitals.find((x) => x.id === e.hospitalId);
        return (
          <div key={e.id}>
            <b>{e.ambulanceId}</b> → {h.name} · {e.acceptance === 'accepted' ? 'confirmed' : 'not confirmed'}
            {' · '}hospital data {formatAge(h.lastUpdated, now)}
            {' · '}{e.routeInfo ? `cached route ${e.routeInfo.distanceKm} km, ${e.routeInfo.etaMin} min` : 'no cached route'}
          </div>
        );
      })}
      <div>Pending updates: {queue.length ? queue.map((q) => LABELS[q.type]).join(', ') : 'none'}</div>
    </div>
  );
}