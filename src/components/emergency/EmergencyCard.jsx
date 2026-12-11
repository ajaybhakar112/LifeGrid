import StatusBadge from '../common/StatusBadge';
import { CATEGORY_LABELS, SEVERITY_LABELS, STATUS_LABELS } from '../../data/emergencies';
import { haversineKm, estimateRoadKm, estimateEtaMinutes } from '../../utils/routeUtils';
import { formatAge } from '../../utils/readinessUtils';

const SEVERITY_TONE = { critical: 'danger', serious: 'warning', stable: 'success' };

export default function EmergencyCard({ emergency, hospital, now }) {
  let eta = null;
  if (hospital) {
    const km = estimateRoadKm(haversineKm(emergency.lat, emergency.lng, hospital.lat, hospital.lng));
    eta = emergency.routeInfo?.etaMin ?? estimateEtaMinutes(km);
  }

  return (
    <div className={`list-item ${emergency.severity}`}>
      <div className="list-main">
        <div className="row">
          <strong>{CATEGORY_LABELS[emergency.category]}</strong>
          <StatusBadge tone={SEVERITY_TONE[emergency.severity]}>
            {SEVERITY_LABELS[emergency.severity]}
          </StatusBadge>
        </div>
        <div className="muted">
          {emergency.id} · {emergency.locationLabel} · {emergency.ambulanceId} · {formatAge(emergency.createdAt, now)}
        </div>
        <div className="muted">
          {hospital ? `To ${hospital.name}${eta ? ` · est. ${eta} min (straight-line estimate)` : ''}` : 'Destination not assigned'}
        </div>
      </div>
      <StatusBadge tone={emergency.status === 'accepted' || emergency.status === 'en_route' ? 'success' : 'info'}>
        {STATUS_LABELS[emergency.status]}
      </StatusBadge>
    </div>
  );
}