const minutesAgo = (m) => new Date(Date.now() - m * 60000).toISOString();

// All hospitals are FICTIONAL demonstration data. Nothing here is real hospital information.
export const hospitals = [
  {
    id: 'H01', name: 'Kharghar Valley Hospital', area: 'Kharghar', lat: 19.0474, lng: 73.0699,
    icuTotal: 12, icuAvailable: 3, generalBeds: 40,
    specialists: { cardiologist: 0, neurosurgeon: 1, traumaSurgeon: 1 },
    ventilators: 4, bloodAvailable: true, ed: { total: 10, available: 4 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(4), acceptance: 'none',
  },
  {
    // Incomplete data on purpose: the "needs verification" case in the demo
    id: 'H02', name: 'Belapur Lifeline Hospital', area: 'Belapur', lat: 19.0237, lng: 73.0392,
    icuTotal: null, icuAvailable: null, generalBeds: null,
    specialists: { cardiologist: null, neurosurgeon: null, traumaSurgeon: null },
    ventilators: null, bloodAvailable: null, ed: { total: null, available: null },
    dataSource: 'UNKNOWN', lastUpdated: null, acceptance: 'none',
  },
  {
    id: 'H03', name: 'Vashi Cardiac & Critical Care', area: 'Vashi', lat: 19.0771, lng: 72.9986,
    icuTotal: 20, icuAvailable: 5, generalBeds: 60,
    specialists: { cardiologist: 2, neurosurgeon: 0, traumaSurgeon: 1 },
    ventilators: 8, bloodAvailable: true, ed: { total: 15, available: 6 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(2), acceptance: 'none',
  },
  {
    id: 'H04', name: 'Sion Central Trauma Centre', area: 'Sion', lat: 19.039, lng: 72.8619,
    icuTotal: 30, icuAvailable: 6, generalBeds: 90,
    specialists: { cardiologist: 1, neurosurgeon: 1, traumaSurgeon: 3 },
    ventilators: 12, bloodAvailable: true, ed: { total: 25, available: 9 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(6), acceptance: 'none',
  },
  {
    id: 'H05', name: 'Kurla Neuro Institute', area: 'Kurla', lat: 19.0728, lng: 72.8826,
    icuTotal: 14, icuAvailable: 2, generalBeds: 35,
    specialists: { cardiologist: 0, neurosurgeon: 2, traumaSurgeon: 0 },
    ventilators: 5, bloodAvailable: true, ed: { total: 8, available: 3 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(9), acceptance: 'none',
  },
  {
    id: 'H06', name: 'Andheri West Medical Centre', area: 'Andheri', lat: 19.1136, lng: 72.8697,
    icuTotal: 18, icuAvailable: 4, generalBeds: 55,
    specialists: { cardiologist: 1, neurosurgeon: 1, traumaSurgeon: 1 },
    ventilators: 7, bloodAvailable: false, ed: { total: 12, available: 5 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(11), acceptance: 'none',
  },
  {
    id: 'H07', name: 'Dadar Heritage Hospital', area: 'Dadar', lat: 19.0178, lng: 72.8478,
    icuTotal: 16, icuAvailable: 1, generalBeds: 48,
    specialists: { cardiologist: 2, neurosurgeon: 0, traumaSurgeon: 1 },
    ventilators: 3, bloodAvailable: true, ed: { total: 10, available: 2 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(15), acceptance: 'none',
  },
  {
    id: 'H08', name: 'Thane Lakeview Hospital', area: 'Thane', lat: 19.2183, lng: 72.9781,
    icuTotal: 22, icuAvailable: 7, generalBeds: 70,
    specialists: { cardiologist: 2, neurosurgeon: 1, traumaSurgeon: 2 },
    ventilators: 9, bloodAvailable: true, ed: { total: 14, available: 7 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(3), acceptance: 'none',
  },
  {
    id: 'H09', name: 'Airoli Emergency Hospital', area: 'Airoli', lat: 19.159, lng: 72.999,
    icuTotal: 10, icuAvailable: 2, generalBeds: 30,
    specialists: { cardiologist: 1, neurosurgeon: 0, traumaSurgeon: 1 },
    ventilators: 3, bloodAvailable: true, ed: { total: 8, available: 3 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(7), acceptance: 'none',
  },
  {
    // Stale data on purpose: freshness check
    id: 'H10', name: 'Panvel Community Hospital', area: 'Panvel', lat: 18.9894, lng: 73.1175,
    icuTotal: 8, icuAvailable: 3, generalBeds: 25,
    specialists: { cardiologist: 1, neurosurgeon: 0, traumaSurgeon: 0 },
    ventilators: 2, bloodAvailable: true, ed: { total: 6, available: 3 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(140), acceptance: 'none',
  },
  {
    // ICU full: shows the "limited" state
    id: 'H11', name: 'Mulund Sunrise Hospital', area: 'Mulund', lat: 19.1726, lng: 72.9425,
    icuTotal: 12, icuAvailable: 0, generalBeds: 28,
    specialists: { cardiologist: 1, neurosurgeon: 0, traumaSurgeon: 1 },
    ventilators: 0, bloodAvailable: true, ed: { total: 8, available: 1 },
    dataSource: 'SIMULATED', lastUpdated: minutesAgo(12), acceptance: 'none',
  },
];