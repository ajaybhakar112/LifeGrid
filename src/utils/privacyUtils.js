// Limits what each role sees. This is a UI-level filter only: with no backend it is NOT real access control.

// What a receiving hospital needs to prepare. No exact location, no patient identifiers.
export function hospitalView(emergency) {
  return {
    id: emergency.id,
    category: emergency.category,
    severity: emergency.severity,
    ambulanceId: emergency.ambulanceId,
    pickupArea: emergency.locationLabel,
    requiredResources: emergency.requiredResources ?? [],
    preAlertAt: emergency.preAlertAt ?? null,
  };
}

function familyHeadline(e) {
  if (e.status === 'arrived') return 'Arrived at the hospital';
  if (e.status === 'en_route') {
    return e.acceptance === 'accepted' ? 'On the way to the hospital' : 'On the way, hospital confirmation pending';
  }
  if (e.acceptance === 'accepted') return 'Hospital confirmed';
  if (e.hospitalId) return 'Waiting for the hospital to confirm';
  if (e.acceptance === 'rejected') return 'Arranging another hospital';
  return 'Ambulance assigned, choosing a hospital';
}

// What a family member sees. No category, severity or medical resources.
export function familyView(emergency, ambulance, hospital) {
  const arrived = emergency.status === 'arrived';
  const confirmed = emergency.acceptance === 'accepted';
  return {
    ref: emergency.id,
    ambulanceId: emergency.ambulanceId,
    arrived,
    confirmed,
    headline: familyHeadline(emergency),
    steps: [
      { label: 'Request received', done: true },
      { label: 'Hospital contacted', done: !!emergency.hospitalId },
      { label: 'Hospital confirmed', done: confirmed },
      { label: 'On the way', done: ['en_route', 'arrived'].includes(emergency.status) },
      { label: 'Arrived', done: arrived },
    ],
    // After arrival the ambulance may be on another call, so stop showing it
    ambulancePosition: !arrived && ambulance ? { lat: ambulance.lat, lng: ambulance.lng } : null,
    hospital: hospital
      ? { id: hospital.id, name: hospital.name, area: hospital.area, lat: hospital.lat, lng: hospital.lng }
      : null,
    updates: emergency.familyLog ?? [],
  };
}