import { useEffect, useState } from 'react';
import { planRoute } from '../services/routingService';

const EMPTY = {
  status: 'idle', key: null, routes: [], baseline: null, blocked: null,
  source: null, detourFound: true, error: null,
};

export function useRoute({ origin, destination, closures, forceFallback }) {
  const key = origin && destination
    ? [origin.lat, origin.lng, destination.lat, destination.lng, closures.map((c) => c.id).join('+'), forceFallback ? 'F' : 'O'].join('|')
    : null;
  const [result, setResult] = useState(EMPTY);

  useEffect(() => {
    if (!key) {
      setResult(EMPTY);
      return undefined;
    }
    let cancelled = false;
    setResult((prev) => ({ ...prev, status: 'loading' }));
    planRoute(origin, destination, closures, { forceFallback })
      .then((r) => { if (!cancelled) setResult({ status: 'ready', key, ...r }); })
      .catch((e) => { if (!cancelled) setResult({ ...EMPTY, status: 'error', error: e.message }); });
    return () => { cancelled = true; };
    // key captures every input that matters
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // stale = the stored result belongs to a different request than the one now wanted
  return { ...result, stale: result.key !== key };
}