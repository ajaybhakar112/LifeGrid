import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/common/StatusBadge';
import DataSourceTag from '../components/common/DataSourceTag';
import EmptyState from '../components/common/EmptyState';
import ResourceEditor from '../components/hospital/ResourceEditor';
import IncomingRequest from '../components/hospital/IncomingRequest';
import { CATEGORY_LABELS } from '../data/emergencies';
import { getReadiness } from '../utils/readinessUtils';
import { createNotification } from '../services/notificationService';

const INCOMING = ['pre_alert_sent', 'accepted', 'en_route'];
const show = (v) => (v === null || v === undefined ? '—' : v);

const currentValues = (h) => ({
  icuTotal: h.icuTotal,
  icuAvailable: h.icuAvailable,
  generalBeds: h.generalBeds,
  specialists: { ...h.specialists },
  ventilators: h.ventilators,
  bloodAvailable: h.bloodAvailable,
  ed: { ...h.ed },
});

export default function HospitalDashboard() {
  const { state, dispatch, now } = useApp();
  const { hospitals, emergencies } = state;
  const [pickedId, setPickedId] = useState(null);
  const [flash, setFlash] = useState('');

  const incomingCount = (id) => emergencies.filter((e) => e.hospitalId === id && INCOMING.includes(e.status)).length;
  const defaultId = (hospitals.find((h) => incomingCount(h.id) > 0) ?? hospitals[0]).id;
  const hospital = hospitals.find((h) => h.id === pickedId) ?? hospitals.find((h) => h.id === defaultId);

  const incoming = emergencies.filter((e) => e.hospitalId === hospital.id && INCOMING.includes(e.status));
  const completed = emergencies.filter((e) => e.hospitalId === hospital.id && e.status === 'arrived');
  const readiness = getReadiness(hospital, now);
  const knownData = hospital.dataSource !== 'UNKNOWN';

  const showFlash = (msg) => {
    setFlash(msg);
    setTimeout(() => setFlash(''), 3000);
  };

  const saveValues = (values, message = 'Availability saved as a demo hospital report.') => {
    dispatch({
      type: 'UPDATE_HOSPITAL', hospitalId: hospital.id, values, at: Date.now(),
      notification: createNotification({
        type: 'info', title: `${hospital.name} updated availability`,
        message: `Demo hospital report: ICU free ${values.icuAvailable}, ED free ${values.ed.available}, ventilators ${values.ventilators}.`,
      }),
    });
    showFlash(message);
  };

  const adjustIcu = (delta) => {
    const next = Math.min(hospital.icuTotal, Math.max(0, hospital.icuAvailable + delta));
    if (next === hospital.icuAvailable) return;
    saveValues({ ...currentValues(hospital), icuAvailable: next }, `ICU free beds set to ${next}.`);
  };

  const accept = (e) =>
    dispatch({
      type: 'HOSPITAL_ACCEPT', emergencyId: e.id, at: Date.now(),
      notification: createNotification({
        type: 'success', title: `${hospital.name} accepted`,
        message: `${e.ambulanceId}: destination confirmed. ICU bed temporarily reserved (simulated, 15 min).`,
      }),
    });

  const reject = (e) =>
    dispatch({
      type: 'HOSPITAL_REJECT', emergencyId: e.id, at: Date.now(),
      notification: createNotification({
        type: 'danger', title: `${hospital.name} declined`,
        message: `${e.ambulanceId}: alternatives re-ranked. Choose a new destination.`,
      }),
    });

  const preparing = (e) =>
    dispatch({
      type: 'MARK_PREPARING', emergencyId: e.id,
      notification: createNotification({
        type: 'info', title: `${hospital.name}: team preparing`,
        message: `Emergency team is getting ready for ${e.ambulanceId} (${CATEGORY_LABELS[e.category]}).`,
      }),
    });

  const arrived = (e) =>
    dispatch({
      type: 'MARK_ARRIVED', emergencyId: e.id, at: Date.now(),
      notification: createNotification({
        type: 'success', title: `${e.ambulanceId} arrived`,
        message: `Handover at ${hospital.name}. Ambulance is available again.`,
      }),
    });

  return (
    <div className="stack">
      <div className="card">
        <div className="page-actions">
          <label className="field picker">Viewing as hospital
            <select className="input" value={hospital.id} onChange={(e) => setPickedId(e.target.value)}>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} {incomingCount(h.id) ? `(${incomingCount(h.id)} incoming)` : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            <StatusBadge tone={readiness.tone}>{readiness.label}</StatusBadge>
            <DataSourceTag source={hospital.dataSource} lastUpdated={hospital.lastUpdated} now={now} />
          </div>
        </div>
        <div className="muted" style={{ marginTop: 8 }}>
          Demo view: in a real deployment each hospital would sign in to its own account. Anything saved here is a simulated report, not a live feed.
        </div>
      </div>

      {!knownData && (
        <div className="banner">
          This hospital has no availability data, so dispatchers see it as "Needs verification". Fill in every field and save to publish a demo report.
        </div>
      )}

      <div className="grid grid-hospital">
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h2>Incoming ambulance requests ({incoming.length})</h2>
            </div>
            {incoming.length === 0 ? (
              <EmptyState
                title="No incoming requests"
                message="Pre-alerts appear here when a crew sends one from the Ambulance dashboard."
              />
            ) : (
              <div className="stack">
                {incoming.map((e) => (
                  <IncomingRequest
                    key={e.id} emergency={e} hospital={hospital} now={now}
                    onAccept={accept} onReject={reject} onPreparing={preparing} onArrived={arrived}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header"><h2>Handovers completed ({completed.length})</h2></div>
            {completed.length === 0 ? (
              <EmptyState title="None yet" message="Completed arrivals are listed here." />
            ) : (
              <div className="list">
                {completed.map((e) => (
                  <div key={e.id} className="list-item">
                    <span>{e.id} · {CATEGORY_LABELS[e.category]} · {e.ambulanceId}</span>
                    <StatusBadge tone="success">Arrived</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Current availability</h2></div>
            <div className="metrics big">
              <span>ICU free <b>{show(hospital.icuAvailable)}</b>{hospital.icuTotal !== null && <i> / {hospital.icuTotal}</i>}</span>
              <span>ED free <b>{show(hospital.ed.available)}</b>{hospital.ed.total !== null && <i> / {hospital.ed.total}</i>}</span>
              <span>Vent. <b>{show(hospital.ventilators)}</b></span>
              <span>Cardio <b>{show(hospital.specialists.cardiologist)}</b></span>
              <span>Neuro <b>{show(hospital.specialists.neurosurgeon)}</b></span>
              <span>Trauma <b>{show(hospital.specialists.traumaSurgeon)}</b></span>
            </div>
            {knownData && (
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn" onClick={() => adjustIcu(-1)} disabled={hospital.icuAvailable === 0}>
                  <Minus size={14} /> ICU bed occupied
                </button>
                <button className="btn" onClick={() => adjustIcu(1)} disabled={hospital.icuAvailable >= hospital.icuTotal}>
                  <Plus size={14} /> ICU bed freed
                </button>
              </div>
            )}
            {flash && <div className="notice notice-success" style={{ marginTop: 12 }}>{flash}</div>}
          </div>

          <div className="card">
            <div className="card-header"><h2>Update resources</h2></div>
            <ResourceEditor
              key={`${hospital.id}-${hospital.lastUpdated}`}
              hospital={hospital}
              onSave={(values) => saveValues(values)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}