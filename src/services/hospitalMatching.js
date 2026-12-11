import { CLINICAL_RULES, RESOURCES, RESOURCE_OPTIONS } from '../data/clinicalRules';
import { haversineKm, estimateRoadKm, estimateEtaMinutes } from '../utils/routeUtils';
import { formatAge, getFreshness, getReadiness } from '../utils/readinessUtils';

const read = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const meets = (value, min) => value === true || (typeof value === 'number' && value >= min);

export function getRequirements(emergency, rules = CLINICAL_RULES) {
  const rule = rules[emergency.category] ?? rules.other;
  const crewKeys = RESOURCE_OPTIONS
    .filter((o) => emergency.requiredResources?.includes(o.label))
    .map((o) => o.key);
  const mandatory = [...new Set([...rule.mandatory, ...crewKeys])];
  const preferred = rule.preferred.filter((k) => !mandatory.includes(k));
  return { rule, mandatory, preferred };
}

function evaluate(h, emergency, req, now) {
  const km = Number(estimateRoadKm(haversineKm(emergency.lat, emergency.lng, h.lat, h.lng)).toFixed(1));
  const etaMin = estimateEtaMinutes(km);
  const base = {
    hospital: h, distanceKm: km, etaMin, readiness: getReadiness(h, now),
    passed: [], reasons: [], preferredMissing: [], score: Infinity, rejected: false,
  };

  if (emergency.rejectedHospitalIds?.includes(h.id)) {
    return { ...base, status: 'excluded', rejected: true, reasons: ['Declined this request'] };
  }
  if (h.dataSource === 'UNKNOWN') {
    return { ...base, status: 'verify', reasons: ['No availability data. Phone verification required.'] };
  }

  const missing = req.mandatory.filter((k) => !meets(read(h, RESOURCES[k].path), RESOURCES[k].min));
  if (missing.length) {
    return { ...base, status: 'excluded', reasons: missing.map((k) => `No ${RESOURCES[k].label} available`) };
  }

  const passed = req.mandatory.map((k) => RESOURCES[k].label);
  const freshness = getFreshness(h.lastUpdated, now);
  if (freshness.level === 'stale') {
    return {
      ...base, status: 'verify', passed,
      reasons: [`Data last updated ${formatAge(h.lastUpdated, now)}. Phone verification required.`],
    };
  }

  const preferredMissing = req.preferred
    .filter((k) => !meets(read(h, RESOURCES[k].path), RESOURCES[k].min))
    .map((k) => RESOURCES[k].label);

  // Lower is better: travel time first, then small penalties for weaker data or thin capacity
  const score =
    etaMin +
    (freshness.level === 'aging' ? 3 : 0) +
    preferredMissing.length * 4 +
    (h.icuAvailable === 1 ? 2 : 0);

  return { ...base, status: 'eligible', passed, preferredMissing, score };
}

export function matchHospitals(emergency, hospitals, now = Date.now(), rules = CLINICAL_RULES) {
  const req = getRequirements(emergency, rules);
  const results = hospitals.map((h) => evaluate(h, emergency, req, now));

  const eligible = results.filter((r) => r.status === 'eligible').sort((a, b) => a.score - b.score);
  const verify = results.filter((r) => r.status === 'verify').sort((a, b) => a.etaMin - b.etaMin);
  const excluded = results.filter((r) => r.status === 'excluded').sort((a, b) => a.etaMin - b.etaMin);
  const nearest = [...results].sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? null;

  // No clinically eligible hospital: nearest known emergency department, for stabilisation only
  const fallback = eligible.length
    ? null
    : results
        .filter((r) => !r.rejected && r.hospital.dataSource !== 'UNKNOWN' && r.hospital.ed.available >= 1)
        .sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? null;

  return { eligible, verify, excluded, recommended: eligible[0] ?? null, nearest, fallback, requirements: req };
}

export function buildExplanation(match) {
  const { requirements, recommended, nearest, eligible, verify, fallback } = match;
  const lines = [];
  lines.push(`Mandatory for ${requirements.rule.label}: ${requirements.mandatory.map((k) => RESOURCES[k].label).join(', ')}.`);
  if (requirements.rule.note) lines.push(requirements.rule.note);

  if (recommended) {
    lines.push(
      `${recommended.hospital.name} is recommended. It meets every mandatory requirement and has the best overall score (travel time, then data freshness and optional resources) among ${eligible.length} eligible hospital${eligible.length === 1 ? '' : 's'}.`
    );
    if (nearest && nearest.hospital.id !== recommended.hospital.id) {
      const why = nearest.status === 'eligible'
        ? 'it scored lower overall'
        : nearest.reasons.join('; ').toLowerCase();
      lines.push(`The nearest hospital, ${nearest.hospital.name} (${nearest.distanceKm} km), was not chosen because ${why}.`);
    }
  } else {
    lines.push('No hospital in the dataset is both clinically eligible and confirmed by fresh data.');
    if (fallback) {
      lines.push(`Fallback: ${fallback.hospital.name} is the nearest known emergency department. Use for stabilisation only and confirm by phone.`);
    }
  }
  if (verify.length) {
    lines.push(`${verify.length} hospital${verify.length === 1 ? '' : 's'} could not be confirmed and need phone verification. They are not treated as unavailable.`);
  }
  lines.push('Rules are illustrative hackathon decision-support logic. Crew judgement always takes priority.');
  return lines;
}

// Used by the Hospital dashboard: does this hospital's CURRENT data meet each mandatory requirement?
export function checkRequirements(h, emergency, rules = CLINICAL_RULES) {
  const req = getRequirements(emergency, rules);
  return req.mandatory.map((k) => ({
    key: k,
    label: RESOURCES[k].label,
    ok: meets(read(h, RESOURCES[k].path), RESOURCES[k].min),
  }));
}