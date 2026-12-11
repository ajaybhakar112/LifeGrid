import { Check, X, Users, DoorOpen } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { CATEGORY_LABELS, SEVERITY_LABELS } from '../../data/emergencies';
import { haversineKm, estimateRoadKm, estimateEtaMinutes } from '../../utils/routeUtils';
import { formatAge } from '../../utils/readinessUtils';
import { hospitalView } from '../../utils/privacyUtils';
import { checkRequirements } from '../../services/hospitalMatching';

const SEVERITY_TONE = { critical: 'danger', serious: 'warning', stable: 'success' };

export default function IncomingRequest({ emergency, hospital, now, onAccept, onReject, onPreparing, onArrived }) {
  const view = hospitalView(emergency);
  const km = estimateRoadKm(haversineKm(emergency.lat, emergency.lng, hospital.lat, hospital.lng));
  const eta = emergency.routeInfo?.etaMin ?? estimateEtaMinutes(km);
  const checks = checkRequirements(hospital, emergency);
  const unmet = checks.filter((c) => !c.ok);

  const pending = emergency.acceptance === 'pending';
  const accepted = emergency.acceptance === 'accepted';
  const minsLeft = emergency.reservedUntil ? Math.round((emergency.reservedUntil - now) / 60000) : null;

  return (
    <div className={`req-card ${view.severity}`}>
      <div className="h-head">
        <div>
          <div className="row">
            <strong>{CATEGORY_LABELS[view.category]}</strong>
            <StatusBadge tone={SEVERITY_TONE[view.severity]}>{SEVERITY_LABELS[view.severity]}</StatusBadge>
          </div>
          <div className="muted">
            {view.id} · {view.ambulanceId} · pickup area: {view.pickupArea}
            {view.preAlertAt ? ` · alert ${formatAge(new Date(view.preAlertAt).toISOString(), now)}` : ''}
          </div>
        </div>
        <div className="row">
          <StatusBadge tone="info">ETA ~{eta} min</StatusBadge>
          <StatusBadge tone={accepted ? 'success' : 'warning'}>
            {accepted ? 'Accepted' : 'Awaiting your response'}
          </StatusBadge>
        </div>
      </div>

      <div className="muted">ETA is a straight-line estimate from the pickup area.</div>

      <div className="chips">
        {checks.map((c) => (
          <span key={c.key} className={`chip ${c.ok ? 'chip-pass' : 'chip-fail'}`}>
            {c.ok ? <Check size={12} /> : <X size={12} />} {c.label}
          </span>
        ))}
        {checks.length === 0 && <span className="muted">No specific resources required.</span>}
      </div>

      {unmet.length > 0 && pending && (
        <div className="notice notice-warning">
          <strong>Your current availability does not meet this request</strong>
          <div>Missing: {unmet.map((c) => c.label).join(', ')}. Update your resources or decline so the crew can be re-routed.</div>
        </div>
      )}

      {accepted && (
        <div className="muted">
          {minsLeft !== null && minsLeft > 0 && `ICU bed held for this ambulance (simulated), about ${minsLeft} min left. `}
          {minsLeft !== null && minsLeft <= 0 && 'Simulated bed hold has expired. '}
          {emergency.teamPreparing ? 'Emergency team is preparing.' : 'Emergency team not yet marked as preparing.'}
        </div>
      )}

      <div className="row">
        {pending && (
          <>
            <button className="btn btn-primary" onClick={() => onAccept(emergency)}><Check size={14} /> Accept ambulance</button>
            <button className="btn btn-danger" onClick={() => onReject(emergency)}><X size={14} /> Reject</button>
          </>
        )}
        {accepted && (
          <>
            <button className="btn" disabled={emergency.teamPreparing} onClick={() => onPreparing(emergency)}>
              <Users size={14} /> {emergency.teamPreparing ? 'Team preparing' : 'Mark team preparing'}
            </button>
            <button className="btn btn-primary" onClick={() => onArrived(emergency)}>
              <DoorOpen size={14} /> Mark ambulance arrived
            </button>
          </>
        )}
      </div>
    </div>
  );
}