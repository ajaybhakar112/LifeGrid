import { closureKey, commitPosition, isRouteCurrent, SIM_SPEEDUP } from '../utils/simulationUtils';
import { createNotification } from '../services/notificationService';

const BOOT = Date.now();
const shift = (iso, ms) => (iso ? new Date(new Date(iso).getTime() + ms).toISOString() : iso);
const find = (state, id) => state.emergencies.find((e) => e.id === id);
const patch = (state, id, values) => ({
  ...state,
  emergencies: state.emergencies.map((e) => (e.id === id ? { ...e, ...values } : e)),
});
const commitAll = (state) => state.emergencies.reduce((s, e) => commitPosition(s, e.id), state);

export function withSimulation(reducer) {
  return (state, action) => {
    switch (action.type) {
      case 'TICK': {
        let changed = false;
        const emergencies = state.emergencies.map((e) => {
          if (e.status !== 'en_route' || !isRouteCurrent(e, state) || e.progress >= 1) return e;
          changed = true;
          const totalSeconds = Math.max(1, e.routeInfo.etaMin) * 60;
          return { ...e, progress: Math.min(1, (e.progress ?? 0) + SIM_SPEEDUP / totalSeconds) };
        });
        return changed ? { ...state, emergencies } : state;
      }

      case 'SET_ROUTE': {
        const e = find(state, action.emergencyId);
        const info = action.routeInfo;
        const outdated = !e
          || e.hospitalId !== info.destinationId
          || info.closureIds !== closureKey(state)
          || info.forced !== !!state.forceFallback;
        if (outdated) return state;
        return patch(reducer(state, action), e.id, { progress: 0 });
      }

      case 'SELECT_ROUTE': {
        const e = find(state, action.emergencyId);
        const option = e?.routeInfo?.options?.[action.index];
        if (!option || e.progress > 0) return state;
        return patch(state, e.id, { routeInfo: { ...e.routeInfo, ...option, selected: action.index } });
      }

      case 'SET_FALLBACK':
        return { ...commitAll(state), forceFallback: action.value };

      case 'TRIGGER_ROAD_CLOSURE':
      case 'CLEAR_ROAD_CLOSURE':
        return reducer(commitAll(state), action);

      case 'SEND_PRE_ALERT': {
        const e = find(state, action.emergencyId);
        const next = reducer(commitPosition(state, action.emergencyId), action);
        // An ambulance that was moving keeps moving towards the new destination
        return patch(next, action.emergencyId, {
          progress: 0,
          wasMoving: false,
          ...(e?.wasMoving || e?.status === 'en_route' ? { status: 'en_route' } : {}),
        });
      }

      case 'HOSPITAL_ACCEPT': {
        const e = find(state, action.emergencyId);
        const hospital = state.hospitals.find((h) => h.id === e?.hospitalId);
        const next = reducer(state, action);
        if (next === state) return state;
        return patch(next, e.id, { bedHeld: hospital?.icuAvailable > 0 });
      }

      case 'HOSPITAL_REJECT': {
        const e = find(state, action.emergencyId);
        if (!e?.hospitalId) return state;
        let next = reducer(commitPosition(state, e.id), action);
        // Release the held bed if an accepted request is withdrawn
        if (e.acceptance === 'accepted' && e.bedHeld) {
          next = {
            ...next,
            hospitals: next.hospitals.map((h) =>
              h.id === e.hospitalId ? { ...h, icuAvailable: h.icuAvailable + 1 } : h
            ),
          };
        }
        return patch(next, e.id, {
          progress: 0, wasMoving: e.status === 'en_route',
          teamPreparing: false, reservedUntil: null, bedHeld: false,
        });
      }

      case 'MARK_ARRIVED':
        return patch(reducer(state, action), action.emergencyId, { progress: 0 });

      case 'RESET_DEMO': {
        // Re-stamp the seed data so it doesn't turn stale in a long-open tab
        const next = reducer(state, action);
        const age = Date.now() - BOOT;
        return {
          ...next,
          hospitals: next.hospitals.map((h) => ({ ...h, lastUpdated: shift(h.lastUpdated, age) })),
          emergencies: next.emergencies.map((e) => ({ ...e, createdAt: shift(e.createdAt, age) })),
        };
      }

      default:
        return reducer(state, action);
    }
  };
}

// Actions that need the network. While offline they wait in a queue.
const NEEDS_NETWORK = new Set([
  'SEND_PRE_ALERT', 'HOSPITAL_ACCEPT', 'HOSPITAL_REJECT', 'UPDATE_HOSPITAL',
  'MARK_PREPARING', 'MARK_ARRIVED', 'TRIGGER_ROAD_CLOSURE', 'CLEAR_ROAD_CLOSURE',
]);

export function withNetwork(reducer) {
  return (state, action) => {
    if (action.type === 'SET_NETWORK') {
      if (action.online !== !!state.offline) return state;
      if (!action.online) {
        return reducer({ ...state, offline: true, queue: [] }, {
          type: 'ADD_NOTIFICATION',
          notification: createNotification({
            type: 'danger', title: 'Network lost (simulated)',
            message: 'Cached destination and route retained. Updates will be queued.',
          }),
        });
      }
      let next = { ...state, offline: false, queue: [] };
      for (const queued of state.queue ?? []) next = reducer(next, queued);
      return reducer(next, {
        type: 'ADD_NOTIFICATION',
        notification: createNotification({
          type: 'success', title: 'Network restored',
          message: `${state.queue?.length ?? 0} queued update(s) delivered.`,
        }),
      });
    }

    if (state.offline && NEEDS_NETWORK.has(action.type)) {
      const key = `${action.type}|${action.emergencyId ?? action.hospitalId ?? ''}`;
      const others = (state.queue ?? []).filter((q) => q.key !== key);
      return { ...state, queue: [...others, { ...action, key }] };
    }
    return reducer(state, action);
  };
}