import { Check, X, Send } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import DataSourceTag from '../common/DataSourceTag';

const show = (v) => (v === null || v === undefined ? '—' : v);
const yesNo = (v) => (v === null || v === undefined ? '—' : v ? 'Yes' : 'No');
const CONFIRMATION = {
  none: 'Not yet requested', pending: 'Awaiting response', accepted: 'Accepted', rejected: 'Declined',
};

export default function HospitalCard({ result, rank, recommended, confirmation = 'none', alerted, canAlert, onAlert, now, label }) {
  const h = result.hospital;
  const unverified = result.status === 'verify';

  return (
    <div className={`h-card ${recommended ? 'recommended' : ''} ${result.status === 'excluded' ? 'excluded' : ''}`}>
      <div className="h-head">
        <div>
          <div className="row">
            {rank && <span className="rank">{rank}</span>}
            <strong>{h.name}</strong>
          </div>
          <div className="muted">{h.area} · {result.distanceKm} km · est. {result.etaMin} min (estimate)</div>
        </div>
        <div className="row">
          {label && <StatusBadge tone="warning">{label}</StatusBadge>}
          {recommended && <StatusBadge tone="success">Recommended</StatusBadge>}
          {alerted && <StatusBadge tone="info">Pre-alert sent</StatusBadge>}
          <StatusBadge tone={result.readiness.tone}>{result.readiness.label}</StatusBadge>
        </div>
      </div>

      <div className="metrics">
        <span>ICU <b>{show(h.icuAvailable)}</b></span>
        <span>ED <b>{show(h.ed.available)}</b></span>
        <span>Vent. <b>{show(h.ventilators)}</b></span>
        <span>Cardio <b>{show(h.specialists.cardiologist)}</b></span>
        <span>Neuro <b>{show(h.specialists.neurosurgeon)}</b></span>
        <span>Trauma <b>{show(h.specialists.traumaSurgeon)}</b></span>
        <span>Blood <b>{yesNo(h.bloodAvailable)}</b></span>
      </div>

      <div className="chips">
        {result.passed.map((p) => <span key={p} className="chip chip-pass"><Check size={12} /> {p}</span>)}
        {result.reasons.map((r) => (
          <span key={r} className={`chip ${unverified ? 'chip-warn' : 'chip-fail'}`}>
            {!unverified && <X size={12} />} {r}
          </span>
        ))}
        {result.preferredMissing.map((p) => <span key={p} className="chip chip-warn">Optional missing: {p}</span>)}
      </div>

      <div className="h-foot">
        <DataSourceTag source={h.dataSource} lastUpdated={h.lastUpdated} now={now} />
        <span className="muted">Confirmation: {CONFIRMATION[confirmation]}</span>
        {onAlert && result.status !== 'excluded' && (
          <button className={`btn ${result.status === 'eligible' || label ? 'btn-primary' : ''}`} disabled={!canAlert} onClick={() => onAlert(result)}>
            <Send size={14} /> {unverified ? 'Send pre-alert (unverified)' : 'Send pre-alert'}
          </button>
        )}
      </div>
    </div>
  );
}