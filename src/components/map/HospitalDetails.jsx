import { Check, X, Send } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import DataSourceTag from '../common/DataSourceTag';
import { getReadiness } from '../../utils/readinessUtils';
import { checkRequirements } from '../../services/hospitalMatching';
import { haversineKm, estimateRoadKm, estimateEtaMinutes } from '../../utils/routeUtils';

const show = (v) => (v === null || v === undefined ? '—' : v);
const yesNo = (v) => (v === null || v === undefined ? '—' : v ? 'Yes' : 'No');
const CONFIRMATION = { none: 'Not yet requested', pending: 'Awaiting response', accepted: 'Accepted', rejected: 'Declined' };

export default function HospitalDetails({ hospital: h, emergency, ambulance, routeHere, now, onClose, onPreAlert }) {
  const readiness = getReadiness(h, now);
  const unknown = h.dataSource === 'UNKNOWN';
  const isDest = emergency?.hospitalId === h.id;
  const declined = emergency?.rejectedHospitalIds?.includes(h.id);
  const checks = emergency && !unknown ? checkRequirements(h, emergency) : [];

  let estimate = null;
  if (ambulance) {
    const km = estimateRoadKm(haversineKm(ambulance.lat, ambulance.lng, h.lat, h.lng));
    estimate = { km: Number(km.toFixed(1)), eta: estimateEtaMinutes(km) };
  }

  const canAlert = emergency && !emergency.hospitalId && !declined;

  return (
    <div className="card">
      <div className="card-header">
        <h2>{h.name}</h2>
        <button className="btn" onClick={onClose} aria-label="Close hospital details"><X size={14} /></button>
      </div>

      <div className="row">
        <StatusBadge tone={readiness.tone}>{readiness.label}</StatusBadge>
        {isDest && <StatusBadge tone="info">Destination</StatusBadge>}
        {declined && <StatusBadge tone="danger">Declined this request</StatusBadge>}
      </div>
      <div className="muted" style={{ margin: '6px 0 10px' }}>{h.area}</div>

      <div className="metrics">
        <span>ICU <b>{show(h.icuAvailable)}</b>{h.icuTotal !== null && <i>/{h.icuTotal}</i>}</span>
        <span>ED <b>{show(h.ed.available)}</b></span>
        <span>Vent. <b>{show(h.ventilators)}</b></span>
        <span>Cardio <b>{show(h.specialists.cardiologist)}</b></span>
        <span>Neuro <b>{show(h.specialists.neurosurgeon)}</b></span>
        <span>Trauma <b>{show(h.specialists.traumaSurgeon)}</b></span>
        <span>Blood <b>{yesNo(h.bloodAvailable)}</b></span>
      </div>

      <div style={{ margin: '10px 0' }}>
        <DataSourceTag source={h.dataSource} lastUpdated={h.lastUpdated} now={now} />
      </div>

      {routeHere ? (
        <div className="muted">Route: <b>{routeHere.distanceKm} km</b> · ETA <b>{routeHere.etaMin} min</b> ({routeHere.source === 'OSRM' ? 'OSRM road route' : 'fallback estimate'})</div>
      ) : estimate ? (
        <div className="muted">Straight-line estimate from {ambulance.id}: ~{estimate.km} km · ~{estimate.eta} min</div>
      ) : null}

      {emergency && (
        <>
          <div className="muted" style={{ margin: '10px 0 6px' }}>Suitability for {emergency.id} (illustrative rules)</div>
          {unknown ? (
            <div className="notice notice-warning">No availability data. Suitability cannot be judged. Verify by phone.</div>
          ) : (
            <div className="chips">
              {checks.map((c) => (
                <span key={c.key} className={`chip ${c.ok ? 'chip-pass' : 'chip-fail'}`}>
                  {c.ok ? <Check size={12} /> : <X size={12} />} {c.label}
                </span>
              ))}
            </div>
          )}
          <div className="muted" style={{ marginTop: 8 }}>
            Confirmation: {isDest ? CONFIRMATION[emergency.acceptance ?? 'none'] : 'Not yet requested'}
          </div>
        </>
      )}

      {canAlert && (
        <div style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={() => onPreAlert(h)}>
            <Send size={14} /> {unknown ? 'Send pre-alert (unverified)' : 'Send pre-alert'}
          </button>
        </div>
      )}
      {emergency && emergency.hospitalId && !isDest && (
        <div className="muted" style={{ marginTop: 10 }}>
          {emergency.id} already has a destination. A declined request re-opens the choice.
        </div>
      )}
    </div>
  );
}