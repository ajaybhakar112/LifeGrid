const minutesAgo = (m) => new Date(Date.now() - m * 60000).toISOString();

export const CATEGORY_LABELS = {
  cardiac: 'Cardiac emergency',
  stroke: 'Stroke',
  trauma: 'Major trauma',
  obstetric: 'Obstetric emergency',
  other: 'Other emergency',
};

export const SEVERITY_LABELS = { critical: 'Critical', serious: 'Serious', stable: 'Stable' };

export const STATUS_LABELS = {
  awaiting_hospital: 'Matching hospital',
  pre_alert_sent: 'Awaiting hospital confirmation',
  accepted: 'Hospital accepted',
  en_route: 'En route',
  arrived: 'Arrived',
};

export const ACTIVE_STATUSES = ['awaiting_hospital', 'pre_alert_sent', 'accepted', 'en_route'];

// Seeded background emergencies (simulated)
export const emergencies = [
  {
    id: 'E-1001', category: 'stroke', severity: 'critical',
    locationLabel: 'Andheri West', lat: 19.1136, lng: 72.8467,
    ambulanceId: 'AMB-102', hospitalId: 'H05', status: 'en_route',
    requiredResources: ['Neurosurgeon', 'ICU bed'], createdAt: minutesAgo(14),
    acceptance: 'accepted', rejectedHospitalIds: [],
  },
  {
    id: 'E-1002', category: 'trauma', severity: 'serious',
    locationLabel: 'Kurla', lat: 19.0728, lng: 72.8826,
    ambulanceId: 'AMB-103', hospitalId: 'H04', status: 'pre_alert_sent',
    requiredResources: ['Trauma surgeon', 'ICU bed', 'Ventilator'], createdAt: minutesAgo(5),
    acceptance: 'pending', rejectedHospitalIds: [],
  },
];