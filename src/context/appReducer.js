import { hospitals } from '../data/hospitals';
import { ambulances } from '../data/ambulances';
import { emergencies } from '../data/emergencies';
import { createNotification } from '../services/notificationService';

const RESERVATION_MS = 15 * 60 * 1000; // simulated temporary capacity reservation

export function freshState() {
  return {
    hospitals,
    ambulances,
    emergencies,
    closures: [],
    notifications: [
      createNotification({
        type: 'info', title: 'Prototype started',
        message: 'All hospital, ambulance and emergency data is simulated.',
      }),
      createNotification({
        type: 'warning', title: 'Belapur Lifeline Hospital',
        message: 'No availability feed. Phone verification required.',
      }),
    ],
  };
}

const patchEmergency = (state, id, patch) => ({
  ...state,
  emergencies: state.emergencies.map((e) => (e.id === id ? { ...e, ...patch } : e)),
});

const addNotification = (state, n) =>
  n ? { ...state, notifications: [n, ...state.notifications].slice(0, 50) } : state;

export function appReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE': // state arriving from another browser tab
      return action.state;

    case 'RESET_DEMO':
      return freshState();

    case 'ADD_NOTIFICATION':
      return addNotification(state, action.notification);

    case 'REGISTER_EMERGENCY': {
      const e = action.emergency;
      return addNotification(
        {
          ...state,
          emergencies: [e, ...state.emergencies],
          // Ambulance is with the patient, so it moves to the emergency location
          ambulances: state.ambulances.map((a) =>
            a.id === e.ambulanceId ? { ...a, status: 'dispatched', lat: e.lat, lng: e.lng } : a
          ),
        },
        action.notification
      );
    }

    case 'SEND_PRE_ALERT':
      return addNotification(
        patchEmergency(state, action.emergencyId, {
          hospitalId: action.hospitalId,
          status: 'pre_alert_sent',
          acceptance: 'pending',
          preAlertAt: action.at,
          routeInfo: null, // route belongs to the previous destination
        }),
        action.notification
      );

    case 'HOSPITAL_ACCEPT': {
      const e = state.emergencies.find((x) => x.id === action.emergencyId);
      if (!e || !e.hospitalId) return state;
      const next = patchEmergency(state, e.id, {
        acceptance: 'accepted',
        status: e.status === 'en_route' ? 'en_route' : 'accepted',
        reservedUntil: action.at + RESERVATION_MS,
      });
      return addNotification(
        {
          ...next,
          hospitals: next.hospitals.map((h) =>
            h.id === e.hospitalId && typeof h.icuAvailable === 'number' && h.icuAvailable > 0
              ? { ...h, icuAvailable: h.icuAvailable - 1, lastUpdated: new Date(action.at).toISOString() }
              : h
          ),
        },
        action.notification
      );
    }

    case 'HOSPITAL_REJECT': {
      const e = state.emergencies.find((x) => x.id === action.emergencyId);
      if (!e || !e.hospitalId) return state;
      return addNotification(
        patchEmergency(state, e.id, {
          acceptance: 'rejected',
          hospitalId: null,
          status: 'awaiting_hospital',
          routeInfo: null,
          rejectedHospitalIds: [...(e.rejectedHospitalIds ?? []), e.hospitalId],
        }),
        action.notification
      );
    }

    case 'START_NAVIGATION':
      return addNotification(patchEmergency(state, action.emergencyId, { status: 'en_route' }), action.notification);

    case 'UPDATE_HOSPITAL':
      return addNotification(
        {
          ...state,
          hospitals: state.hospitals.map((h) =>
            h.id === action.hospitalId
              ? {
                  ...h,
                  ...action.values,
                  // A demo hospital report is still SIMULATED, never LIVE
                  dataSource: 'SIMULATED',
                  lastUpdated: new Date(action.at).toISOString(),
                }
              : h
          ),
        },
        action.notification
      );

    case 'MARK_PREPARING':
      return addNotification(
        patchEmergency(state, action.emergencyId, { teamPreparing: true }),
        action.notification
      );

    case 'MARK_ARRIVED': {
      const e = state.emergencies.find((x) => x.id === action.emergencyId);
      if (!e) return state;
      const dest = state.hospitals.find((h) => h.id === e.hospitalId);
      const next = patchEmergency(state, e.id, { status: 'arrived', arrivedAt: action.at, reservedUntil: null });
      return addNotification(
        {
          ...next,
          // Ambulance is now at the hospital and free for the next call
          ambulances: next.ambulances.map((a) =>
            a.id === e.ambulanceId
              ? { ...a, status: 'available', lat: dest ? dest.lat : a.lat, lng: dest ? dest.lng : a.lng }
              : a
          ),
        },
        action.notification
      );
    }

    // ---------- Step 5: routing and simulated disruptions ----------
    case 'SET_ROUTE':
      return addNotification(
        patchEmergency(state, action.emergencyId, { routeInfo: action.routeInfo }),
        action.notification
      );

    case 'TRIGGER_ROAD_CLOSURE':
      // One closure at a time keeps the demo easy to follow
      return addNotification({ ...state, closures: [action.closure] }, action.notification);

    case 'CLEAR_ROAD_CLOSURE':
      return addNotification({ ...state, closures: [] }, action.notification);

    default:
      return state;
  }
}