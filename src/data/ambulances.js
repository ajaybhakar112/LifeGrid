// FICTIONAL ambulances for demonstration
export const ambulances = [
  { id: 'AMB-101', operator: 'Demo Fleet A', lat: 19.036, lng: 73.068, status: 'available' },
  { id: 'AMB-102', operator: 'Demo Fleet A', lat: 19.105, lng: 72.875, status: 'dispatched' },
  { id: 'AMB-103', operator: 'Demo Fleet B', lat: 19.06, lng: 72.872, status: 'dispatched' },
  { id: 'AMB-104', operator: 'Demo Fleet B', lat: 19.2, lng: 72.97, status: 'available' },
];

export const AMBULANCE_STATUS_LABELS = {
  available: 'Available',
  dispatched: 'On emergency',
  offline: 'Offline',
};