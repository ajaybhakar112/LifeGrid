// ILLUSTRATIVE hackathon decision-support rules. Not real medical protocols.
// Edit this file to change what each emergency type requires.

export const RESOURCES = {
  icu: { label: 'ICU bed', path: 'icuAvailable', min: 1 },
  ed: { label: 'Emergency department capacity', path: 'ed.available', min: 1 },
  cardiologist: { label: 'Cardiologist', path: 'specialists.cardiologist', min: 1 },
  neurosurgeon: { label: 'Neurosurgeon', path: 'specialists.neurosurgeon', min: 1 },
  traumaSurgeon: { label: 'Trauma surgeon', path: 'specialists.traumaSurgeon', min: 1 },
  ventilator: { label: 'Ventilator', path: 'ventilators', min: 1 },
  blood: { label: 'Blood availability', path: 'bloodAvailable', min: 1 },
};

export const CLINICAL_RULES = {
  cardiac: {
    label: 'Cardiac emergency',
    mandatory: ['icu', 'ed', 'cardiologist'],
    preferred: ['ventilator', 'blood'],
  },
  stroke: {
    label: 'Stroke',
    mandatory: ['icu', 'ed', 'neurosurgeon'],
    preferred: ['ventilator'],
  },
  trauma: {
    label: 'Major trauma',
    mandatory: ['icu', 'ed', 'traumaSurgeon'],
    preferred: ['blood', 'ventilator'],
  },
  obstetric: {
    label: 'Obstetric emergency',
    mandatory: ['icu', 'ed'],
    preferred: ['blood'],
    note: 'Obstetric specialist data is not modelled in this prototype.',
  },
  other: {
    label: 'Other emergency',
    mandatory: ['ed'],
    preferred: ['icu'],
  },
};

// Resources the crew can tick on the form. Ticking one makes it mandatory for that emergency.
export const RESOURCE_OPTIONS = [
  { label: 'ICU bed', key: 'icu' },
  { label: 'Ventilator', key: 'ventilator' },
  { label: 'Blood', key: 'blood' },
];