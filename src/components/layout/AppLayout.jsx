import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import SimulationEngine from '../demo/SimulationEngine';
import DemoControls from '../demo/DemoControls';
import OfflineBanner from '../demo/OfflineBanner';

export default function AppLayout() {
  return (
    <div className="app">
      <Sidebar />
      <div className="app-main">
        <Navbar />
        <main className="page">
          <OfflineBanner />
          <Outlet />
        </main>
      </div>
      <SimulationEngine />
      <DemoControls />
    </div>
  );
}