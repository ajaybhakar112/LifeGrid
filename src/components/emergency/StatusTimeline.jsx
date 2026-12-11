import { Check } from 'lucide-react';

export default function StatusTimeline({ emergency: e }) {
  const steps = [
    { label: 'Emergency received', done: true },
    { label: 'Hospital selected', done: !!e.hospitalId },
    { label: 'Pre-alert sent', done: !!e.hospitalId && e.acceptance !== 'none' },
    { label: 'Hospital accepted', done: e.acceptance === 'accepted' },
    { label: 'Ambulance en route', done: ['en_route', 'arrived'].includes(e.status) },
    { label: 'Arrived', done: e.status === 'arrived' },
  ];
  const currentIndex = steps.findIndex((s) => !s.done);

  return (
    <ol className="timeline">
      {steps.map((s, i) => (
        <li key={s.label} className={s.done ? 'done' : i === currentIndex ? 'current' : ''}>
          <span className="tl-dot">{s.done ? <Check size={12} /> : i + 1}</span>
          <span>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}