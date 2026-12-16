import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navigation, Check, X, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import EmergencyForm from '../components/emergency/EmergencyForm';
import StatusTimeline from '../components/emergency/StatusTimeline';
import HospitalCard from '../components/hospital/HospitalCard';
import MatchExplanation from '../components/hospital/MatchExplanation';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import { ACTIVE_STATUSES, CATEGORY_LABELS, SEVERITY_LABELS, STATUS_LABELS } from '../data/emergencies';
import { PRESET_LOCATIONS } from '../data/locations';
import { matchHospitals, buildExplanation } from '../services/hospitalMatching';
import { createNotification } from '../services/notificationService';

const ACCEPT_TONE = { none: 'neutral', pending: 'warning', accepted: 'success', rejected: 'danger' };
const ACCEPT_LABEL = { none: 'No request', pending: 'Awaiting hospital', accepted: 'Hospital accepted', rejected: 'Hospital declined' };

export default function AmbulanceDashboard() {
  const { state, dispatch, now } = useApp();
  const { hospitals, ambulances, emergencies } = state;
  const [selectedId, setSelectedId] = useState(null);

  const active = emergencies.filter((e) => ACTIVE_STATUSES.includes(e.status));
  const selected = active.find((e) => e.id === selectedId) ?? active[0] ?? null;
  const hospById = Object.fromEntries(hospitals.map((h) => [h.id, h]));
  const dest = selected?.hospitalId ? hospById[selected.hospitalId] : null;

  const match = useMemo(
    () => (selected ? matchHospitals(selected, hospitals, now) : null),
    [selected, hospitals, now]
  );

  const register = (v) => {
    const loc = PRESET_LOCATIONS.find((l) => l.id === v.locationId);
    const id = `E-${String(Date.now()).slice(-5)}`;
    const emergency = {
      id, category: v.category, severity: v.severity,
      locationLabel: loc.label, lat: loc.lat, lng: loc.lng,
      ambulanceId: v.ambulanceId, hospitalId: null,
      status: 'awaiting_hospital', acceptance: 'none',
      requiredResources: v.resources, rejectedHospitalIds: [],
      createdAt: new Date().toISOString(),
    };
    dispatch({
      type: 'REGISTER_EMERGENCY', emergency,
      notification: createNotification({
        type: 'danger', title: `New emergency ${id}`,
        message: `${CATEGORY_LABELS[v.category]} (${SEVERITY_LABELS[v.severity]}) at ${loc.label}. ${v.ambulanceId} assigned.`,
      }),
    });
    setSelectedId(id);
  };

  const sendPreAlert = (result) => {
    const h = result.hospital;
    dispatch({
      type: 'SEND_PRE_ALERT', emergencyId: selected.id, hospitalId: h.id, at: Date.now(),
      notification: createNotification({
        type: 'info', audience: 'hospital', title: `Pre-alert to ${h.name}`,
        message: `${CATEGORY_LABELS[selected.category]} · ${SEVERITY_LABELS[selected.severity]} · ${selected.ambulanceId} · ETA ${result.etaMin} min · needs ${selected.requiredResources.join(', ') || 'standard care'}.`,
      }),
    });
  };

  const respond = (accept) => {
    const name = dest?.name ?? 'Hospital';
    dispatch({
      type: accept ? 'HOSPITAL_ACCEPT' : 'HOSPITAL_REJECT', emergencyId: selected.id, at: Date.now(),
      notification: createNotification({
        type: accept ? 'success' : 'danger',
        title: accept ? `${name} accepted` : `${name} declined`,
        message: accept
          ? `${selected.ambulanceId}: destination confirmed. ICU bed temporarily reserved (simulated, 15 min).`
          : `${selected.ambulanceId}: alternatives re-ranked. Choose a new destination.`,
      }),
    });
  };

  const startNavigation = () =>
    dispatch({
      type: 'START_NAVIGATION', emergencyId: selected.id,
      notification: createNotification({
        type: 'info', title: `${selected.ambulanceId} en route`,
        message: `Heading to ${dest.name}${selected.acceptance === 'pending' ? ' (provisional, awaiting confirmation)' : ''}.`,
      }),
    });

  const alerted = !!selected?.hospitalId;
  const declinedNames = (selected?.rejectedHospitalIds ?? []).map((id) => hospById[id]?.name).filter(Boolean);

  return (
    <div className="grid grid-ambulance">
      <div className="stack">
        <EmergencyForm availableAmbulances={ambulances.filter((a) => a.status === 'available')} onSubmit={register} />
      </div>

      <div className="stack">
        {!selected ? (
          <div className="card">
            <EmptyState title="No active emergency" message="Register an emergency to see ranked hospital recommendations." />
          </div>
        ) : (
          <>
            <div className="card">
              <div className="card-header">
                <h2>Active mission</h2>
                <select className="input select-inline" value={selected.id} onChange={(e) => setSelectedId(e.target.value)}>
                  {active.map((e) => <option key={e.id} value={e.id}>{e.id} · {CATEGORY_LABELS[e.category]}</option>)}
                </select>
              </div>

              <div className="mission-summary">
                <div>
                  <strong>{CATEGORY_LABELS[selected.category]}</strong>
                  <div className="muted">
                    {SEVERITY_LABELS[selected.severity]} · {selected.locationLabel} · {selected.ambulanceId} · needs {selected.requiredResources.join(', ') || 'standard care'}
                  </div>
                  <div className="muted">Destination: {dest ? dest.name : 'not yet selected'}</div>
                </div>
                <div className="row">
                  <StatusBadge tone={ACCEPT_TONE[selected.acceptance ?? 'none']}>{ACCEPT_LABEL[selected.acceptance ?? 'none']}</StatusBadge>
                  <StatusBadge tone="info">{STATUS_LABELS[selected.status]}</StatusBadge>
                </div>
              </div>

              <StatusTimeline emergency={selected} />

              {declinedNames.length > 0 && (
                <div className="banner" style={{ marginTop: 12 }}>
                  Declined by: {declinedNames.join(', ')}. Recommendations below were recalculated.
                </div>
              )}

              {selected.acceptance === 'pending' && (
                <div className="notice notice-warning" style={{ marginTop: 12 }}>
                  <strong>Awaiting hospital response</strong>
                  <div>The crew may start moving towards this provisional destination. If the hospital declines, the system re-ranks alternatives.</div>
                </div>
              )}

              <div className="row" style={{ marginTop: 12 }}>
                {alerted && selected.status !== 'en_route' && (
                  <button className="btn btn-primary" onClick={startNavigation}>
                    <Navigation size={16} /> {selected.acceptance === 'accepted' ? 'Start navigation' : 'Start moving (provisional)'}
                  </button>
                )}
                {selected.status === 'en_route' && (
  <>
    <StatusBadge tone="success">Navigating</StatusBadge>
    <Link className="btn" to="/app/map">Open route on Live Map</Link>
  </>
)}
              </div>

              {selected.acceptance === 'pending' && (
                <div className="demo-bar">
                  <span className="muted">Demo only, simulates the hospital's reply (the Hospital dashboard will do this properly):</span>
                  <button className="btn" onClick={() => respond(true)}><Check size={14} /> Hospital accepts</button>
                  <button className="btn btn-danger" onClick={() => respond(false)}><X size={14} /> Hospital declines</button>
                </div>
              )}
            </div>

            {match && <MatchExplanation lines={buildExplanation(match)} />}

            <div className="card">
              <div className="card-header"><h2>Clinically eligible hospitals ({match.eligible.length})</h2></div>
              {match.eligible.length === 0 ? (
                <>
                  <EmptyState title="No clinically eligible hospital" message="Use the fallback below and confirm by phone." />
                  {match.fallback && (
                    <div className="stack">
                      <div className="banner"><ShieldAlert size={14} style={{ verticalAlign: -2 }} /> Fallback: stabilisation only. Not a clinical match.</div>
                      <HospitalCard
                        result={match.fallback} label="Fallback" now={now}
                        confirmation={selected.hospitalId === match.fallback.hospital.id ? selected.acceptance : 'none'}
                        alerted={selected.hospitalId === match.fallback.hospital.id}
                        canAlert={!alerted} onAlert={sendPreAlert}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="stack">
                  {match.eligible.map((r, i) => (
                    <HospitalCard
                      key={r.hospital.id} result={r} rank={i + 1} now={now}
                      recommended={i === 0}
                      confirmation={selected.hospitalId === r.hospital.id ? selected.acceptance : 'none'}
                      alerted={selected.hospitalId === r.hospital.id}
                      canAlert={!alerted} onAlert={sendPreAlert}
                    />
                  ))}
                </div>
              )}
            </div>

            {match.verify.length > 0 && (
              <div className="card">
                <div className="card-header"><h2>Needs verification ({match.verify.length})</h2></div>
                <div className="stack">
                  {match.verify.map((r) => (
                    <HospitalCard
                      key={r.hospital.id} result={r} now={now}
                      confirmation={selected.hospitalId === r.hospital.id ? selected.acceptance : 'none'}
                      alerted={selected.hospitalId === r.hospital.id}
                      canAlert={!alerted} onAlert={sendPreAlert}
                    />
                  ))}
                </div>
              </div>
            )}

            <details className="card">
              <summary><strong>Excluded hospitals ({match.excluded.length})</strong> <span className="muted">missing a mandatory requirement</span></summary>
              <div className="stack" style={{ marginTop: 12 }}>
                {match.excluded.map((r) => <HospitalCard key={r.hospital.id} result={r} now={now} />)}
              </div>
            </details>
          </>
        )}
      </div>
    </div>
  );
}