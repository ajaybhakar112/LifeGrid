
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Ambulance,
  ShieldCheck,
  Clock,
  Plus,
  RotateCcw,
} from 'lucide-react';

import { useApp } from '../context/AppContext';

import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import DataSourceTag from '../components/common/DataSourceTag';
import EmptyState from '../components/common/EmptyState';

import EmergencyCard from '../components/emergency/EmergencyCard';
import NotificationPanel from '../components/notifications/NotificationPanel';

import MapView from '../components/map/MapView';

import { ACTIVE_STATUSES } from '../data/emergencies';
import { AMBULANCE_STATUS_LABELS } from '../data/ambulances';

import { getReadiness } from '../utils/readinessUtils';

const show = (v) => (v === null || v === undefined ? '—' : v);

export default function DispatchDashboard() {
  const { state, dispatch, now } = useApp();
  const navigate = useNavigate();

  const { hospitals, ambulances, emergencies, notifications } = state;

  const active = emergencies.filter((e) =>
    ACTIVE_STATUSES.includes(e.status)
  );

  const hospById = Object.fromEntries(
    hospitals.map((h) => [h.id, h])
  );

  const availableAmbulances = ambulances.filter(
    (a) => a.status === 'available'
  ).length;

  const readyHospitals = hospitals.filter(
    (h) => getReadiness(h, now).key === 'ready'
  ).length;

  const pending = emergencies.filter(
    (e) => e.acceptance === 'pending'
  ).length;

  return (
    <>
      <div className="page-actions">
        <div className="banner">
          All hospital, ambulance and emergency data in this prototype is simulated.
        </div>

        <div className="row">
          <button
            className="btn"
            onClick={() => dispatch({ type: 'RESET_DEMO' })}
          >
            <RotateCcw size={16} />
            Reset demo data
          </button>

          <button
            className="btn btn-primary"
            onClick={() => navigate('/app/ambulance')}
          >
            <Plus size={16} />
            New emergency
          </button>
        </div>
      </div>

      <div className="grid grid-4">
        <StatCard
          label="Active emergencies"
          value={active.length}
          icon={AlertTriangle}
          tone="red"
          hint="Currently being handled"
        />

        <StatCard
          label="Available ambulances"
          value={`${availableAmbulances}/${ambulances.length}`}
          icon={Ambulance}
          tone="cyan"
          hint="Ready to dispatch"
        />

        <StatCard
          label="Hospitals ready"
          value={`${readyHospitals}/${hospitals.length}`}
          icon={ShieldCheck}
          tone="green"
          hint="Fresh data, ICU and ED capacity"
        />

        <StatCard
          label="Pending confirmations"
          value={pending}
          icon={Clock}
          tone="amber"
          hint="Awaiting hospital response"
        />
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2>Mumbai region · live view (simulated)</h2>

            <div className="legend">
              <span><i className="dot" style={{ background: '#22c55e' }} /> Ready</span>
              <span><i className="dot" style={{ background: '#f59e0b' }} /> Verify</span>
              <span><i className="dot" style={{ background: '#ef4444' }} /> Limited</span>
              <span><i className="dot" style={{ background: '#64748b' }} /> Unknown</span>
              <span><i className="dot" style={{ background: '#38bdf8' }} /> Ambulance</span>
            </div>
          </div>

          <MapView
            hospitals={hospitals}
            ambulances={ambulances}
            emergencies={active}
            now={now}
          />
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-header">
              <h2>Active emergencies</h2>
            </div>

            {active.length === 0 ? (
              <EmptyState
                title="No active emergencies"
                message="Create a new emergency to begin."
              />
            ) : (
              <div className="list">
                {active.map((e) => (
                  <EmergencyCard
                    key={e.id}
                    emergency={e}
                    hospital={hospById[e.hospitalId]}
                    now={now}
                  />
                ))}
              </div>
            )}
          </div>

          <NotificationPanel
            notifications={notifications}
            now={now}
          />
        </div>
      </div>

      <div className="grid grid-2-even">
        <div className="card">
          <div className="card-header">
            <h2>Ambulance status</h2>
          </div>

          <div className="list">
            {ambulances.map((a) => (
              <div key={a.id} className="list-item">
                <div>
                  <strong>{a.id}</strong>
                  <div className="muted">{a.operator}</div>
                </div>

                <StatusBadge
                  tone={
                    a.status === 'available'
                      ? 'success'
                      : a.status === 'offline'
                      ? 'neutral'
                      : 'warning'
                  }
                >
                  {AMBULANCE_STATUS_LABELS[a.status]}
                </StatusBadge>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Data confidence legend</h2>
          </div>

          <div className="list">
            <div className="list-item">
              <StatusBadge tone="success">LIVE</StatusBadge>
              <span className="muted">
                Received from a connected hospital system. None in this prototype.
              </span>
            </div>

            <div className="list-item">
              <StatusBadge tone="info">SIMULATED</StatusBadge>
              <span className="muted">
                Mock data or demo hospital reports.
              </span>
            </div>

            <div className="list-item">
              <StatusBadge tone="neutral">UNKNOWN</StatusBadge>
              <span className="muted">
                No reliable information. Verify by phone.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Hospital readiness overview</h2>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>ICU free</th>
                <th>Cardio</th>
                <th>Neuro</th>
                <th>Trauma</th>
                <th>Vent.</th>
                <th>ED free</th>
                <th>Data</th>
                <th>Readiness</th>
              </tr>
            </thead>

            <tbody>
              {hospitals.map((h) => {
                const r = getReadiness(h, now);

                return (
                  <tr key={h.id}>
                    <td>
                      <strong>{h.name}</strong>
                      <div className="muted">{h.area}</div>
                    </td>

                    <td>
                      {show(h.icuAvailable)}
                      {h.icuTotal !== null && (
                        <span className="muted">
                          {' / '}{h.icuTotal}
                        </span>
                      )}
                    </td>

                    <td>{show(h.specialists.cardiologist)}</td>
                    <td>{show(h.specialists.neurosurgeon)}</td>
                    <td>{show(h.specialists.traumaSurgeon)}</td>
                    <td>{show(h.ventilators)}</td>
                    <td>{show(h.ed.available)}</td>

                    <td>
                      <DataSourceTag
                        source={h.dataSource}
                        lastUpdated={h.lastUpdated}
                        now={now}
                      />
                    </td>

                    <td>
                      <StatusBadge tone={r.tone}>
                        {r.label}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
