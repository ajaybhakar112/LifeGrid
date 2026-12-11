import { useState } from 'react';
import { Save } from 'lucide-react';

const str = (v) => (v === null || v === undefined ? '' : String(v));

const toDraft = (h) => ({
  icuTotal: str(h.icuTotal),
  icuAvailable: str(h.icuAvailable),
  generalBeds: str(h.generalBeds),
  cardiologist: str(h.specialists.cardiologist),
  neurosurgeon: str(h.specialists.neurosurgeon),
  traumaSurgeon: str(h.specialists.traumaSurgeon),
  ventilators: str(h.ventilators),
  edTotal: str(h.ed.total),
  edAvailable: str(h.ed.available),
  blood: h.bloodAvailable === null || h.bloodAvailable === undefined ? '' : h.bloodAvailable ? 'yes' : 'no',
});

const FIELDS = [
  ['icuTotal', 'Total ICU beds'],
  ['icuAvailable', 'Available ICU beds'],
  ['generalBeds', 'General beds'],
  ['cardiologist', 'Cardiologists on duty'],
  ['neurosurgeon', 'Neurosurgeons on duty'],
  ['traumaSurgeon', 'Trauma surgeons on duty'],
  ['ventilators', 'Ventilators free'],
  ['edTotal', 'ED capacity (total)'],
  ['edAvailable', 'ED capacity (available)'],
];

export default function ResourceEditor({ hospital, onSave }) {
  const [draft, setDraft] = useState(() => toDraft(hospital));
  const [errors, setErrors] = useState([]);
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const n = {};
    const errs = [];
    for (const [k, label] of FIELDS) {
      const raw = draft[k].trim();
      if (raw === '') { errs.push(`${label} is required.`); continue; }
      const num = Number(raw);
      if (!Number.isInteger(num) || num < 0) errs.push(`${label} must be a whole number, 0 or more.`);
      else n[k] = num;
    }
    if (draft.blood === '') errs.push('Blood availability is required.');
    if (!errs.length) {
      if (n.icuAvailable > n.icuTotal) errs.push('Available ICU beds cannot exceed total ICU beds.');
      if (n.edAvailable > n.edTotal) errs.push('Available ED capacity cannot exceed total ED capacity.');
    }
    setErrors(errs);
    if (errs.length) return;

    onSave({
      icuTotal: n.icuTotal,
      icuAvailable: n.icuAvailable,
      generalBeds: n.generalBeds,
      specialists: { cardiologist: n.cardiologist, neurosurgeon: n.neurosurgeon, traumaSurgeon: n.traumaSurgeon },
      ventilators: n.ventilators,
      bloodAvailable: draft.blood === 'yes',
      ed: { total: n.edTotal, available: n.edAvailable },
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="form form-3">
        {FIELDS.map(([k, label]) => (
          <label key={k} className="field">{label}
            <input
              className="input" type="number" min="0" step="1"
              value={draft[k]} onChange={(e) => set(k, e.target.value)}
            />
          </label>
        ))}
        <label className="field">Blood available
          <select className="input" value={draft.blood} onChange={(e) => set('blood', e.target.value)}>
            <option value="">Select…</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
      </div>

      {errors.length > 0 && (
        <div className="notice notice-danger" style={{ marginTop: 12 }}>
          {errors.map((m) => <div key={m}>{m}</div>)}
        </div>
      )}

      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn btn-primary" type="submit"><Save size={16} /> Save availability</button>
        <span className="muted">Saved as a demo hospital report (SIMULATED), not a live feed.</span>
      </div>
    </form>
  );
}