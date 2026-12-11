import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Square, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { runDemo, closureOnRoute, preAlertAction, DEMO_ID } from '../../services/demoRunner';
import { matchHospitals } from '../../services/hospitalMatching';
import { createNotification } from '../../services/notificationService';
import { ACTIVE_STATUSES } from '../../data/emergencies';
import { isRouteCurrent } from '../../utils/simulationUtils';

export default function DemoControls() {
  const { state, dispatch, now } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('');
  const [running, setRunning] = useState(false);
  const [pickedId, setPickedId] = useState(null);
  const abort = useRef(null);
  const stateRef = useRef(state);
  const navigateRef = useRef(navigate);
  stateRef.current = state;
  navigateRef.current = navigate;

  useEffect(() => () => abort.current?.abort(), []);

  const active = state.emergencies.filter((e) => ACTIVE_STATUSES.includes(e.status));
  const focus =
    active.find((e) => e.id === pickedId) ??
    active.find((e) => e.id === DEMO_ID) ??
    active.find((e) => e.hospitalId) ??
    active[0] ?? null;
  const dest = state.hospitals.find((h) => h.id === focus?.hospitalId);
  const closed = (state.closures ?? []).length > 0;

  const start = async () => {
    abort.current = new AbortController();
    setRunning(true);
    setPickedId(null);
    try {
      await runDemo({
        dispatch, setStep, signal: abort.current.signal,
        getState: () => stateRef.current,
        navigate: (to) => navigateRef.current(to),
      });
    } catch (e) {
      setStep(e.name === 'AbortError' ? 'Demo stopped.' : e.message);
    } finally {
      setRunning(false);
    }
  };

  const rejection = () => ({
    type: 'HOSPITAL_REJECT', emergencyId: focus.id, at: Date.now(),
    notification: createNotification({ type: 'danger', title: `${dest.name} declined`, message: `${focus.ambulanceId}: choose an alternative.` }),
  });

  const reject = () => { setPickedId(focus.id); dispatch(rejection()); };

  const icuGone = () => {
    setPickedId(focus.id);
    dispatch(rejection());
    dispatch({
      type: 'UPDATE_HOSPITAL', hospitalId: dest.id, values: { icuAvailable: 0 }, at: Date.now(),
      notification: createNotification({ type: 'danger', title: `${dest.name}: ICU full`, message: 'ICU bed no longer available (simulated).' }),
    });
  };

  const assign = () => {
    const match = matchHospitals(focus, state.hospitals, now);
    const result = match.recommended ?? match.fallback;
    setPickedId(focus.id);
    if (!result) { setStep('No eligible or fallback hospital. Verify by phone.'); return; }
    dispatch(preAlertAction(focus, result));
    setStep(`Alternative assigned: ${result.hospital.name}${match.recommended ? '' : ' (stabilisation only)'}`);
  };

  const toggleClosure = () => {
    if (closed) dispatch({ type: 'CLEAR_ROAD_CLOSURE' });
    else dispatch(closureOnRoute(focus));
  };

  if (!open) {
    return (
      <button className="demo-fab" onClick={() => setOpen(true)}>
        <Play size={16} /> Demo
      </button>
    );
  }

  return (
    <div className="card demo-panel">
      <div className="card-header">
        <h2>Demo controls</h2>
        <button className="btn" onClick={() => setOpen(false)} aria-label="Close demo controls"><X size={14} /></button>
      </div>

      {running ? (
        <button className="btn btn-danger" onClick={() => abort.current.abort()}><Square size={14} /> Stop demo</button>
      ) : (
        <button className="btn btn-primary" onClick={start} disabled={state.offline}><Play size={14} /> DEMO MODE</button>
      )}
      <div className="muted">Resets all demo data first.</div>
      {step && <div className="notice notice-info">{step}</div>}

      <label className="field">Apply failures to
        <select className="input" value={focus?.id ?? ''} onChange={(e) => setPickedId(e.target.value)}>
          {active.map((e) => <option key={e.id} value={e.id}>{e.id} · {e.ambulanceId}</option>)}
        </select>
      </label>

      <div className="demo-grid">
        <button className="btn" disabled={running || !dest} onClick={reject}>Hospital rejects</button>
        <button className="btn" disabled={running || !dest || dest.dataSource === 'UNKNOWN'} onClick={icuGone}>ICU unavailable</button>
        <button className="btn" disabled={running || !focus || !!focus.hospitalId} onClick={assign}>Assign alternative</button>
        <button
          className="btn" onClick={toggleClosure}
          disabled={running || (!closed && !(dest && isRouteCurrent(focus, state)))}
        >
          {closed ? 'Clear closure' : 'Road closure'}
        </button>
        <button
          className={`btn ${state.offline ? 'btn-primary' : ''}`} disabled={running}
          onClick={() => dispatch({ type: 'SET_NETWORK', online: !!state.offline })}
        >
          {state.offline ? 'Reconnect' : 'Cut network'}
        </button>
      </div>
    </div>
  );
}