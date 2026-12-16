import { useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../auth/auth';
import FamilyMap from '../components/map/FamilyMap';
import EmptyState from '../components/common/EmptyState';
import { familyView } from '../utils/privacyUtils';
import { formatAge } from '../utils/readinessUtils';
import { isRouteCurrent, SIM_SPEEDUP } from '../utils/simulationUtils';

export default function FamilyTracking() {
  const { state, now } = useApp();
  const { emergencies, ambulances, hospitals } = state;
  const [params, setParams] = useSearchParams();

  const { user } = useAuth();
  const isFamily = user.role === 'family';
  const emergency =
    emergencies.find((e) => e.id === params.get('ref')) ??
    (isFamily ? undefined : emergencies.find((e) => e.status !== 'arrived') ?? emergencies[0]);

  // Family members need the reference code shared by the patient
  if (!emergency && isFamily) {
    return (
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); setParams({ ref: e.target.ref.value.trim().toUpperCase() }); }}>
        <label className="field">Booking reference<input className="input" name="ref" placeholder="E-12345" required /></label>
        {params.get('ref') && <div className="notice notice-warning">No booking has that reference.</div>}
        <button className="btn btn-primary" type="submit">Track ambulance</button>
      </form>
    );
  }

  if (!emergency) {
    return <div className="card"><EmptyState title="Nothing to track" message="Requests appear here once registered." /></div>;
  }

  const view = familyView(
    emergency,
    ambulances.find((a) => a.id === emergency.ambulanceId),
    hospitals.find((h) => h.id === emergency.hospitalId)
  );
  const info = !view.arrived && view.hospital && isRouteCurrent(emergency, state) ? emergency.routeInfo : null;
  const disrupted = !!info?.closureIds && (info.rerouted || info.etaMin > info.baselineEtaMin);

  return (
    <div className="stack">
      <div className="card">
        <div className="page-actions">
          <div>
            <div className="family-headline">{view.headline}</div>
            <div className="muted">Reference {view.ref} · Ambulance {view.ambulanceId}</div>
          </div>
          {!isFamily && <label className="field picker">Demo only: choose a request
            <select className="input" value={view.ref} onChange={(e) => setParams({ ref: e.target.value })}>
              {emergencies.map((e) => <option key={e.id} value={e.id}>{e.id} · {e.locationLabel}</option>)}
            </select>
          </label>}
        </div>
        <ol className="timeline" style={{ marginTop: 14 }}>
          {view.steps.map((s, i) => (
            <li key={s.label} className={s.done ? 'done' : ''}>
              <span className="tl-dot">{s.done ? <Check size={12} /> : i + 1}</span>
              <span>{s.label}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-family">
        <div className="card">
          <div className="card-header"><h2>Ambulance tracking (simulated)</h2></div>
          <FamilyMap
            ambulance={view.ambulancePosition}
            hospital={view.hospital}
            coords={info?.coords}
            fitKey={`${view.ref}|${view.hospital?.id}|${info?.closureIds}|${!!info}|${view.arrived}`}
          />
          <div className="muted" style={{ marginTop: 8 }}>
            Position is simulated and runs {SIM_SPEEDUP}× faster than real time.
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Hospital</h2></div>
            {!view.hospital ? (
              <div className="muted">The ambulance team is arranging a suitable hospital.</div>
            ) : (
              <>
                <strong>{view.hospital.name}</strong>
                <div className="muted">{view.hospital.area}</div>
                <div className={`notice ${view.confirmed ? 'notice-success' : 'notice-warning'}`} style={{ marginTop: 10 }}>
                  {view.confirmed ? 'Confirmed by the hospital' : 'Not yet confirmed. This may change.'}
                </div>
                {!view.arrived && (
                  <div style={{ marginTop: 14 }}>
                    <span className="stat-label">Estimated travel time</span>
                    <div className="stat-value">{info ? `${info.etaMin} min` : 'Calculating…'}</div>
                    {info && <div className="muted">{info.distanceKm} km remaining</div>}
                    {disrupted && <div className="notice notice-warning" style={{ marginTop: 10 }}>A simulated road disruption has changed the journey.</div>}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="card">
            <div className="card-header"><h2>Updates</h2></div>
            {view.updates.length === 0 ? (
              <EmptyState title="No updates yet" message="Changes appear here." />
            ) : (
              <div className="list">
                {view.updates.map((u) => (
                  <div key={u.id} className="notice notice-info">
                    <div>{u.text}</div>
                    <span className="muted">{formatAge(new Date(u.at).toISOString(), now)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="muted">Medical details are not shown here.</div>
    </div>
  );
}