import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { planRoute } from '../../services/routingService';
import { createNotification } from '../../services/notificationService';
import { ACTIVE_STATUSES } from '../../data/emergencies';
import { closureKey, isRouteCurrent } from '../../utils/simulationUtils';
import { downsample } from '../../utils/routeUtils';

// Only one open tab runs the clock and routing
function useIsLeader() {
  const [leader, setLeader] = useState(false);
  useEffect(() => {
    if (!navigator.locks) { setLeader(true); return undefined; }
    const ctrl = new AbortController();
    let release;
    let alive = true;
    navigator.locks
      .request('lifegrid-engine', { signal: ctrl.signal }, () => {
        if (!alive) return undefined;
        setLeader(true);
        return new Promise((resolve) => { release = resolve; });
      })
      .catch(() => {});
    return () => { alive = false; release?.(); ctrl.abort(); };
  }, []);
  return leader;
}

const trim = (r) => ({
  id: r.id, label: r.label, coords: downsample(r.coords, 150), distanceKm: r.distanceKm,
  etaMin: r.etaMin, freeFlowMin: r.freeFlowMin, penaltyMin: r.penaltyMin,
});

function closureNotice(emergency, hospital, plan, closureIds) {
  const prev = emergency.routeInfo;
  if (!prev || prev.closureIds === closureIds) return null;
  const best = plan.routes[0];
  if (closureIds && plan.blocked) {
    return createNotification(
      plan.detourFound
        ? { type: 'warning', title: `${emergency.ambulanceId} rerouted`, message: `New route to ${hospital.name}: ${best.etaMin} min, ${best.distanceKm} km (simulated closure).` }
        : { type: 'danger', title: `No open detour for ${emergency.ambulanceId}`, message: `ETA ${best.etaMin} min includes a simulated delay. Crew judgement required.` }
    );
  }
  if (!closureIds && (prev.rerouted || !prev.detourFound)) {
    return createNotification({ type: 'success', title: 'Route restored', message: `${emergency.ambulanceId}: ETA ${best.etaMin} min.` });
  }
  return null;
}

export default function SimulationEngine() {
  const { state, dispatch } = useApp();
  const leader = useIsLeader();
  const inFlight = useRef(new Set());

  useEffect(() => {
    if (!leader) return undefined;
    const timer = setInterval(() => dispatch({ type: 'TICK' }), 1000);
    return () => clearInterval(timer);
  }, [leader, dispatch]);

  useEffect(() => {
    if (!leader || state.offline) return;
    const closures = state.closures ?? [];
    const closureIds = closureKey(state);
    const forced = !!state.forceFallback;

    state.emergencies.forEach((e) => {
      if (!ACTIVE_STATUSES.includes(e.status) || !e.hospitalId || isRouteCurrent(e, state)) return;
      const ambulance = state.ambulances.find((a) => a.id === e.ambulanceId);
      const hospital = state.hospitals.find((h) => h.id === e.hospitalId);
      const key = [e.id, e.hospitalId, closureIds, forced].join('|');
      if (!ambulance || !hospital || inFlight.current.has(key)) return;
      inFlight.current.add(key);

      planRoute(ambulance, hospital, closures, { forceFallback: forced })
        .then((plan) => {
          const options = plan.routes.map(trim);
          dispatch({
            type: 'SET_ROUTE',
            emergencyId: e.id,
            notification: closureNotice(e, hospital, plan, closureIds),
            routeInfo: {
              ...options[0], options, selected: 0,
              source: plan.source, error: plan.error, detourFound: plan.detourFound,
              blocked: plan.blocked ? trim(plan.blocked) : null,
              rerouted: closures.length > 0 && !!plan.blocked && plan.detourFound,
              baselineEtaMin: plan.baseline.etaMin,
              destinationId: hospital.id, closureIds, forced,
            },
          });
        })
        .catch((err) => console.error('Route planning failed', err))
        .finally(() => inFlight.current.delete(key));
    });
  }, [leader, state, dispatch]);

  return null;
}