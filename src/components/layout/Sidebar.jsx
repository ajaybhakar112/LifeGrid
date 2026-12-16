import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/auth';
import { Activity, Ambulance, Hospital, Map, Users, Siren, LogOut } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/app', label: 'Dispatch', roles: ['crew'], icon: Activity },
  { to: '/app/ambulance', label: 'Ambulance', roles: ['crew'], icon: Ambulance },
  { to: '/app/hospital', label: 'Hospital', roles: ['hospital'], icon: Hospital },
  { to: '/app/book', label: 'Book ambulance', roles: ['patient'], icon: Siren },
  { to: '/app/map', label: 'Live Map', roles: ['patient', 'crew'], icon: Map },
  { to: '/app/family', label: 'Family', roles: ['family', 'crew'], icon: Users },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">+</span>
        <span>LIFEGRID</span>
      </div>

      <nav className="nav">
        {NAV_ITEMS.filter((i) => i.roles.includes(user.role)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/app'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <button className="btn" onClick={logout}>
        <LogOut size={14} /> Sign out
      </button>

      <p className="sidebar-note">Every Second Matters. Every Decision Counts.</p>
    </aside>
  );
}