// Builds family-safe updates by comparing each emergency before and after an action.
// Messages must never include category, severity or medical resources.
function describe(prev, e, hospitals) {
  const name = hospitals.find((h) => h.id === e.hospitalId)?.name ?? 'The hospital';
  if (!prev) return [`Request received. Ambulance ${e.ambulanceId} is assigned.`];

  const out = [];
  if (e.hospitalId && e.hospitalId !== prev.hospitalId) out.push(`${name} has been contacted.`);
  if (e.acceptance === 'accepted' && prev.acceptance !== 'accepted') out.push(`${name} has confirmed it will receive the patient.`);
  if (e.acceptance === 'rejected' && prev.acceptance !== 'rejected') out.push('The destination is changing. Another hospital is being arranged.');
  if (e.teamPreparing && !prev.teamPreparing) out.push('The hospital team is getting ready.');
  if (e.status === 'en_route' && prev.status !== 'en_route') out.push('The ambulance is on the way.');
  if (e.status === 'arrived' && prev.status !== 'arrived') out.push('The ambulance has arrived at the hospital.');

  const route = e.routeInfo;
  const before = prev.routeInfo;
  if (route && route.closureIds !== (before?.closureIds ?? '')) {
    if (route.closureIds && (route.rerouted || route.etaMin > route.baselineEtaMin)) {
      out.push(`A road disruption changed the journey. Estimated travel time is now about ${route.etaMin} min.`);
    } else if (!route.closureIds && before?.closureIds) {
      out.push(`The road disruption has cleared. Estimated travel time is about ${route.etaMin} min.`);
    }
  }
  return out;
}

export function withFamilyUpdates(reducer) {
  return (state, action) => {
    const next = reducer(state, action);
    if (next === state || action.type === 'HYDRATE' || action.type === 'RESET_DEMO') return next;

    return {
      ...next,
      emergencies: next.emergencies.map((e) => {
        const prev = state.emergencies.find((x) => x.id === e.id);
        if (prev === e) return e;
        const messages = describe(prev, e, next.hospitals);
        if (!messages.length) return e;

        const at = Date.now();
        const log = e.familyLog ?? [];
        const added = messages.map((text, i) => ({ id: `${at}-${log.length}-${i}`, at, text })).reverse();
        return { ...e, familyLog: [...added, ...log].slice(0, 20) };
      }),
    };
  };
}