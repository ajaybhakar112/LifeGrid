import { matchHospitals } from './hospitalMatching';
import { createNotification } from './notificationService';
import { PRESET_LOCATIONS } from '../data/locations';
import { CLOSURE_RADIUS_M } from '../data/disruptions';
import { isRouteCurrent } from '../utils/simulationUtils';

export const DEMO_ID = 'E-DEMO';
const STEP_MS = 5000;

const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    const stop = () => reject(new DOMException('Stopped', 'AbortError'));
    if (signal.aborted) { stop(); return; }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); stop(); }, { once: true });
  });

async function waitFor(check, signal, timeoutMs = 40000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (check()) return;
    await sleep(250, signal);
  }
  throw new Error('The route took too long. Keep only one tab open and retry.');
}

export function closureOnRoute(emergency) {
  const { coords } = emergency.routeInfo;
  const [lat, lng] = coords[Math.floor(coords.length * 0.45)];
  return {
    type: 'TRIGGER_ROAD_CLOSURE',
    closure: { id: `C-${Date.now()}`, lat, lng, radiusM: CLOSURE_RADIUS_M, label: 'Simulated road closure / waterlogging', createdAt: Date.now() },
    notification: createNotification({
      type: 'warning', title: 'Road closure reported (simulated)',
      message: `Blocked section ahead of ${emergency.ambulanceId}. Recalculating.`,
    }),
  };
}

export function preAlertAction(emergency, result) {
  return {
    type: 'SEND_PRE_ALERT', emergencyId: emergency.id, hospitalId: result.hospital.id, at: Date.now(),
    notification: createNotification({
      type: 'info', audience: 'hospital', title: `Pre-alert to ${result.hospital.name}`,
      message: `${emergency.category} · ${emergency.severity} · ${emergency.ambulanceId} · ETA ~${result.etaMin} min · needs ${emergency.requiredResources.join(', ') || 'standard care'}.`,
    }),
  };
}

export async function runDemo({ dispatch, getState, navigate, setStep, signal }) {
  const demo = () => getState().emergencies.find((e) => e.id === DEMO_ID);
  const routeReady = () => !!demo() && isRouteCurrent(demo(), getState());
  const kharghar = PRESET_LOCATIONS.find((l) => l.id === 'kharghar');

  setStep('1/7 · Cardiac emergency registered in Kharghar');
  dispatch({ type: 'RESET_DEMO' });
  navigate('/ambulance');
  dispatch({
    type: 'REGISTER_EMERGENCY',
    emergency: {
      id: DEMO_ID, category: 'cardiac', severity: 'critical',
      locationLabel: kharghar.label, lat: kharghar.lat, lng: kharghar.lng,
      ambulanceId: 'AMB-101', hospitalId: null, status: 'awaiting_hospital', acceptance: 'none',
      requiredResources: ['ICU bed'], rejectedHospitalIds: [], createdAt: new Date().toISOString(),
    },
    notification: createNotification({ type: 'danger', title: 'New emergency', message: 'Cardiac emergency at Kharghar. AMB-101 assigned.' }),
  });
  await sleep(STEP_MS, signal);

  setStep('2/7 · Nearest hospital excluded (no cardiologist), Belapur needs verification');
  await sleep(STEP_MS, signal);

  const best = matchHospitals(demo(), getState().hospitals).recommended;
  if (!best) throw new Error('No eligible hospital in the demo data.');
  setStep(`3/7 · Pre-alert sent to ${best.hospital.name}`);
  dispatch(preAlertAction(demo(), best));
  await sleep(STEP_MS, signal);

  setStep(`4/7 · ${best.hospital.name} accepts and prepares`);
  navigate('/hospital');
  await sleep(2500, signal);
  dispatch({
    type: 'HOSPITAL_ACCEPT', emergencyId: DEMO_ID, at: Date.now(),
    notification: createNotification({ type: 'success', title: `${best.hospital.name} accepted`, message: 'AMB-101: destination confirmed.' }),
  });
  await sleep(2000, signal);
  dispatch({ type: 'MARK_PREPARING', emergencyId: DEMO_ID });
  await sleep(2500, signal);

  setStep('5/7 · Route displayed, ambulance moving');
  navigate('/map');
  await waitFor(routeReady, signal);
  dispatch({ type: 'START_NAVIGATION', emergencyId: DEMO_ID });
  await sleep(6000, signal);

  setStep('6/7 · Road closure: rerouting');
  dispatch(closureOnRoute(demo()));
  await sleep(500, signal);
  await waitFor(routeReady, signal);
  await sleep(STEP_MS, signal);

  setStep('7/7 · Family view reflects the change');
  navigate('/family?ref=' + DEMO_ID);
}