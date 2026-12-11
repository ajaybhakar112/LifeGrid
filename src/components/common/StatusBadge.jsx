const TONES = { success: 'badge-success', warning: 'badge-warning', danger: 'badge-danger', info: 'badge-info', neutral: 'badge-neutral' };

export default function StatusBadge({ tone = 'neutral', children }) {
  return <span className={`badge ${TONES[tone] ?? TONES.neutral}`}>{children}</span>;
}