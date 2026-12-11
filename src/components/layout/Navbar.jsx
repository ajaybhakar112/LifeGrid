import { useLocation } from 'react-router-dom';
import { NAV_ITEMS } from './Sidebar';

export default function Navbar() {
  const { pathname } = useLocation();
  const current = NAV_ITEMS.find((item) => item.to === pathname) ?? NAV_ITEMS[0];

  return (
    <header className="navbar">
      <h1>{current.label}</h1>
      <span className="badge badge-warning">Simulated data · Prototype</span>
    </header>
  );
}