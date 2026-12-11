import { Bell } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import { formatAge } from '../../utils/readinessUtils';

export default function NotificationPanel({ notifications, now, limit = 6 }) {
  const items = notifications.slice(0, limit);
  return (
    <div className="card">
      <div className="card-header">
        <h2>Recent activity</h2>
        <Bell size={16} />
      </div>
      {items.length === 0 ? (
        <EmptyState title="No activity yet" message="Alerts and hospital responses appear here." />
      ) : (
        <div className="list">
          {items.map((n) => (
            <div key={n.id} className={`notice notice-${n.type}`}>
              <strong>{n.title}</strong>
              <div>{n.message}</div>
              <span className="muted">{formatAge(new Date(n.createdAt).toISOString(), now)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}