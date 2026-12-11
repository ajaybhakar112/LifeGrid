import { NavLink } from 'react-router-dom';
import { Activity, Ambulance, Hospital, Map, Users } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dispatch', icon: Activity },
  { to: '/ambulance', label: 'Ambulance', icon: Ambulance },
  { to: '/hospital', label: 'Hospital', icon: Hospital },
  { to: '/map', label: 'Live Map', icon: Map },
  { to: '/family', label: 'Family', icon: Users },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">+</span>
        <span>LIFEGRID</span>
      </div>

      <nav className="nav">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <p className="sidebar-note">
        Every Second Matters. Every Decision Counts.
      </p>
    </aside>
  );
}