import { Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../auth/auth';
import EmergencyForm from '../components/emergency/EmergencyForm';
import { matchHospitals } from '../services/hospitalMatching';
import { preAlertAction } from '../services/demoRunner';
import { createNotification } from '../services/notificationService';
import { ACTIVE_STATUSES, CATEGORY_LABELS } from '../data/emergencies';
import { PRESET_LOCATIONS } from '../data/locations';
import { haversineKm, estimateRoadKm, estimateEtaMinutes } from '../utils/routeUtils';

export default function BookAmbulance() {
  const { state, dispatch } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  // One live booking at a time: go straight to the map
  if (state.emergencies.some((e) => e.bookedBy === user.username && ACTIVE_STATUSES.includes(e.status))) {
    return <Navigate to="/app/map" replace />;
  }

  const book = (v) => {
    const loc = PRESET_LOCATIONS.find((l) => l.id === v.locationId);
    const emergency = {
      id: `E-${String(Date.now()).slice(-5)}`, bookedBy: user.username,
      category: v.category, severity: v.severity,
      locationLabel: loc.label, lat: loc.lat, lng: loc.lng,
      ambulanceId: v.ambulanceId, hospitalId: null,
      status: 'awaiting_hospital', acceptance: 'none',
      requiredResources: v.resources, rejectedHospitalIds: [],
      createdAt: new Date().toISOString(),
    };
    dispatch({
      type: 'REGISTER_EMERGENCY', emergency,
      notification: createNotification({ type: 'danger', title: `New emergency ${emergency.id}`, message: `${CATEGORY_LABELS[v.category]} at ${loc.label}.` }),
    });
    const best = matchHospitals(emergency, state.hospitals).recommended;
    if (best) {
      const h = best.hospital;
      const etaMin = estimateEtaMinutes(estimateRoadKm(haversineKm(loc.lat, loc.lng, h.lat, h.lng)));
      dispatch(preAlertAction(emergency, { hospital: h, etaMin }));
    }
    navigate('/app/map');
  };

  return <EmergencyForm availableAmbulances={state.ambulances.filter((a) => a.status === 'available')} onSubmit={book} />;
}