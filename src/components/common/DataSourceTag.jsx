import StatusBadge from './StatusBadge';
import { formatAge, getFreshness } from '../../utils/readinessUtils';

const SOURCE_TONE = { LIVE: 'success', SIMULATED: 'info', UNKNOWN: 'neutral' };
const FRESH_TONE = { fresh: 'muted', aging: 'amber-text', stale: 'red-text', none: 'muted' };

export default function DataSourceTag({ source, lastUpdated, now }) {
  const freshness = getFreshness(lastUpdated, now);
  return (
    <div className="source-tag">
      <StatusBadge tone={SOURCE_TONE[source] ?? 'neutral'}>{source}</StatusBadge>
      <span className={`muted ${FRESH_TONE[freshness.level]}`}>
        {formatAge(lastUpdated, now)}
      </span>
    </div>
  );
}