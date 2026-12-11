import { useState } from 'react';
import { Siren, Zap } from 'lucide-react';
import { CATEGORY_LABELS, SEVERITY_LABELS } from '../../data/emergencies';
import { PRESET_LOCATIONS } from '../../data/locations';
import { RESOURCE_OPTIONS } from '../../data/clinicalRules';

const DEFAULTS = { category: 'cardiac', severity: 'critical', locationId: 'kharghar', ambulanceId: '', resources: ['ICU bed'] };

export default function EmergencyForm({ availableAmbulances, onSubmit }) {
  const [v, setV] = useState(DEFAULTS);
  const set = (patch) => setV((prev) => ({ ...prev, ...patch }));
  const ambulanceId = v.ambulanceId || availableAmbulances[0]?.id || '';

  const toggleResource = (label) =>
    set({ resources: v.resources.includes(label) ? v.resources.filter((r) => r !== label) : [...v.resources, label] });

  const submit = (e) => {
    e.preventDefault();
    if (!ambulanceId) return;
    onSubmit({ ...v, ambulanceId });
  };

  return (
    <form className="card" onSubmit={submit}>
      <div className="card-header">
        <h2>Register emergency</h2>
        <button
          type="button" className="btn"
          onClick={() => setV({ category: 'cardiac', severity: 'critical', locationId: 'kharghar', ambulanceId: 'AMB-101', resources: ['ICU bed'] })}
        >
          <Zap size={14} /> Load Kharghar cardiac scenario
        </button>
      </div>

      {availableAmbulances.length === 0 && (
        <div className="banner" style={{ marginBottom: 12 }}>No ambulance is available. Reset demo data on the Dispatch page.</div>
      )}

      <div className="form">
        <label className="field">Emergency category
          <select className="input" value={v.category} onChange={(e) => set({ category: e.target.value })}>
            {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="field">Severity
          <select className="input" value={v.severity} onChange={(e) => set({ severity: e.target.value })}>
            {Object.entries(SEVERITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="field">Patient location
          <select className="input" value={v.locationId} onChange={(e) => set({ locationId: e.target.value })}>
            {PRESET_LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
        <label className="field">Ambulance
          <select className="input" value={ambulanceId} onChange={(e) => set({ ambulanceId: e.target.value })}>
            {availableAmbulances.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.operator}</option>)}
          </select>
        </label>
        <div className="field form-full">Required resources
          <div className="check-row">
            {RESOURCE_OPTIONS.map((o) => (
              <label key={o.key} className="check">
                <input type="checkbox" checked={v.resources.includes(o.label)} onChange={() => toggleResource(o.label)} />
                {o.label}
              </label>
            ))}
          </div>
          <span className="muted">Ticked items become mandatory. The specialist for the category is always required.</span>
        </div>
        <div className="form-full muted">No patient name or identifiers are collected. Only what the receiving team needs.</div>
        <div className="form-full">
          <button className="btn btn-primary" type="submit" disabled={!ambulanceId}>
            <Siren size={16} /> Register and find hospitals
          </button>
        </div>
      </div>
    </form>
  );
}