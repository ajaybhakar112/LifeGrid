import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../auth/auth';
import { matchHospitals } from '../services/hospitalMatching';
import RouteMap from '../components/map/RouteMap';
import HospitalDetails from '../components/map/HospitalDetails';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import { ACTIVE_STATUSES, CATEGORY_LABELS, SEVERITY_LABELS } from '../data/emergencies';
import { ADVISORY_ZONES, ZONE_KIND_LABEL } from '../data/disruptions';
import { closureOnRoute, preAlertAction } from '../services/demoRunner';
import { isRouteCurrent } from '../utils/simulationUtils';
import { routeHitsCircle, haversineKm, estimateRoadKm, estimateEtaMinutes } from '../utils/routeUtils';

export default function LiveMap() {
  const { state, dispatch, now } = useApp();
  const { hospitals, ambulances, emergencies } = state;
  const closures = state.closures ?? [];
  const [pickedId, setPickedId] = useState(null);
  const [clickedId, setClickedId] = useState(null);
  const [showZones, setShowZones] = useState(true);

  const { user } = useAuth();
  const isCrew = user.role === 'crew';
  // A patient sees only their own booking
  const active = emergencies.filter((e) => ACTIVE_STATUSES.includes(e.status) && (isCrew || e.bookedBy === user.username));
  const emergency = active.find((e) => e.id === pickedId) ?? active.find((e) => e.hospitalId) ?? active[0] ?? null;
  const ambulance = ambulances.find((a) => a.id === emergency?.ambulanceId);
  const dest = hospitals.find((h) => h.id === emergency?.hospitalId);
  const clicked = hospitals.find((h) => h.id === clickedId);

  const info = dest && isRouteCurrent(emergency, state) ? emergency.routeInfo : null;
  const moving = emergency?.progress > 0;
  const chosen = info ? { ...info.options[info.selected], coords: info.coords, distanceKm: info.distanceKm, etaMin: info.etaMin } : null;
  const routes = !info ? [] : moving ? [chosen] : info.options.map((o, i) => (i === info.selected ? chosen : o));
  const selectedIdx = info && !moving ? info.selected : 0;
  const zonesHit = chosen ? ADVISORY_ZONES.filter((z) => routeHitsCircle(chosen.coords, z, z.radiusM)) : [];
  const delay = info ? info.etaMin - info.baselineEtaMin : 0;

  const selectRoute = (index) => dispatch({ type: 'SELECT_ROUTE', emergencyId: emergency.id, index });

  const sendPreAlert = (h) => {
    const km = estimateRoadKm(haversineKm(ambulance.lat, ambulance.lng, h.lat, h.lng));
    dispatch(preAlertAction(emergency, { hospital: h, etaMin: estimateEtaMinutes(km) }));
  };

  const fitPoints = chosen ? chosen.coords : [ambulance, dest].filter(Boolean).map((p) => [p.lat, p.lng]);

  return (
    <div className="stack">
      <div className="banner">
        Roads come from OpenStreetMap via the public OSRM demo server. Traffic, closures, waterlogging and ambulance movement are simulated.
      </div>

      <div className="grid grid-map">
        <div className="card">
          <div className="card-header">
            <h2>Mumbai region · routing view</h2>
            <label className="check">
              <input type="checkbox" checked={showZones} onChange={(e) => setShowZones(e.target.checked)} />
              Advisory zones (simulated)
            </label>
          </div>
          <RouteMap
            hospitals={hospitals} ambulances={isCrew ? ambulances : ambulances.filter((a) => a.id === ambulance?.id)} emergencies={active} now={now}
            focusAmbulanceId={ambulance?.id} destinationId={dest?.id} selectedHospitalId={clickedId}
            onHospitalClick={setClickedId}
            routes={routes} selectedIdx={selectedIdx} onSelectRoute={selectRoute}
            blocked={info?.blocked ?? null} closures={closures}
            zones={showZones ? ADVISORY_ZONES : []}
            fitPoints={fitPoints}
            fitKey={`${emergency?.id}|${dest?.id}|${info?.closureIds}|${info?.source}`}
          />
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Mission</h2></div>
            {!emergency ? (
              <EmptyState title="No active emergency" message={isCrew ? 'Register one on the Ambulance dashboard.' : 'Use Book ambulance to request one.'} />
            ) : (
              <>
                <select className="input" value={emergency.id} onChange={(e) => { setPickedId(e.target.value); setClickedId(null); }}>
                  {active.map((e) => <option key={e.id} value={e.id}>{e.id} · {CATEGORY_LABELS[e.category]} · {e.ambulanceId}</option>)}
                </select>
                <div className="muted" style={{ marginTop: 8 }}>
                  Reference <strong>{emergency.id}</strong> · {SEVERITY_LABELS[emergency.severity]} · pickup {emergency.locationLabel} · destination {dest ? dest.name : 'not yet selected'}
                </div>
                {!dest && isCrew && (
                  <div className="notice notice-warning" style={{ marginTop: 10 }}>
                     Click a hospital to send a pre-alert, or use the <Link to="/app/ambulance">Ambulance dashboard</Link>.
                  </div>
                )}
              </>
            )}
          </div>

          {!isCrew && emergency && !dest && (
            <button className="btn btn-primary" onClick={() => {
              const best = matchHospitals(emergency, hospitals, now).recommended;
              if (best) sendPreAlert(best.hospital);
            }}>
              Alert the next ready hospital
            </button>
          )}

          {dest && (
            <div className="card">
              <div className="card-header">
                <h2>Route</h2>
                {info && (
                  <StatusBadge tone={info.source === 'OSRM' ? 'info' : 'warning'}>
                    {info.source === 'OSRM' ? 'OSRM road route' : 'Fallback estimate'}
                  </StatusBadge>
                )}
              </div>
              {!info ? (
                <div className="muted">{state.offline ? 'Offline: route cannot be calculated.' : 'Calculating route…'}</div>
              ) : (
                <>
                  <div className="route-big">
                    <div><span className="stat-label">Distance</span><b>{info.distanceKm} km</b></div>
                    <div><span className="stat-label">ETA</span><b>{info.etaMin} min</b></div>
                  </div>
                  <div className="muted">{ambulance.id} → {dest.name}</div>

                  {info.source !== 'OSRM' && (
                    <div className="notice notice-warning" style={{ marginTop: 10 }}>
                      {info.error}. This estimated path does not follow real roads.
                    </div>
                  )}
                  {closures.length > 0 && (
                    <div className={`notice ${info.detourFound ? 'notice-warning' : 'notice-danger'}`} style={{ marginTop: 10 }}>
                      <strong>Simulated road closure active</strong>
                      <div>
                        {!info.detourFound
                          ? 'No open detour found. A simulated delay is added.'
                          : info.rerouted
                            ? `Rerouted. ${delay >= 0 ? '+' : ''}${delay} min compared with the blocked route.`
                            : 'This route is not blocked.'}
                      </div>
                    </div>
                  )}
                  {zonesHit.length > 0 && (
                    <div className="notice notice-warning" style={{ marginTop: 10 }}>
                      <strong>Advisory zones on route (simulated)</strong>
                      {zonesHit.map((z) => <div key={z.id}>{ZONE_KIND_LABEL[z.kind]}: {z.label}</div>)}
                    </div>
                  )}

                  {routes.length > 1 && (
                    <div className="stack" style={{ marginTop: 10 }}>
                      {routes.map((r, i) => (
                        <button key={r.id} className={`alt ${i === selectedIdx ? 'selected' : ''}`} onClick={() => selectRoute(i)}>
                          <strong>{r.label}</strong>
                          <span>{r.distanceKm} km · <b>{r.etaMin} min</b></span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {isCrew && (
            <div className="card">
              <div className="card-header"><h2>Simulate disruptions</h2></div>
              <div className="row">
                <button className="btn btn-danger" disabled={!info || closures.length > 0} onClick={() => dispatch(closureOnRoute(emergency))}>
                  <AlertTriangle size={14} /> Trigger road closure
                </button>
                <button className="btn" disabled={!closures.length} onClick={() => dispatch({ type: 'CLEAR_ROAD_CLOSURE' })}>
                  <X size={14} /> Clear
                </button>
              </div>
              <div className="check-col">
                <label className="check">
                  <input type="checkbox" checked={!!state.forceFallback} onChange={(e) => dispatch({ type: 'SET_FALLBACK', value: e.target.checked })} />
                  Simulate routing service failure
                </label>
              </div>
            </div>
          )}

          {isCrew && clicked && (
            <HospitalDetails
              hospital={clicked} emergency={emergency} ambulance={ambulance} now={now}
              routeHere={info && clicked.id === dest.id ? info : null}
              onClose={() => setClickedId(null)} onPreAlert={sendPreAlert}
            />
          )}
        </div>
      </div>
    </div>
  );
}