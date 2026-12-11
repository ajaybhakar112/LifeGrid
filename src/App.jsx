import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Landing from './pages/Landing';
import DispatchDashboard from './pages/DispatchDashboard';
import AmbulanceDashboard from './pages/AmbulanceDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import LiveMap from './pages/LiveMap';
import FamilyTracking from './pages/FamilyTracking';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/app" element={<AppLayout />}>
        <Route index element={<DispatchDashboard />} />
        <Route path="ambulance" element={<AmbulanceDashboard />} />
        <Route path="hospital" element={<HospitalDashboard />} />
        <Route path="map" element={<LiveMap />} />
        <Route path="family" element={<FamilyTracking />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}