import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, RequireRole } from './auth/auth';
import AppLayout from './components/layout/AppLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import BookAmbulance from './pages/BookAmbulance';
import DispatchDashboard from './pages/DispatchDashboard';
import AmbulanceDashboard from './pages/AmbulanceDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import LiveMap from './pages/LiveMap';
import FamilyTracking from './pages/FamilyTracking';

const only = (roles, page) => <RequireRole roles={roles}>{page}</RequireRole>;

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/app" element={only(null, <AppLayout />)}>
          <Route index element={only(['crew'], <DispatchDashboard />)} />
          <Route path="ambulance" element={only(['crew'], <AmbulanceDashboard />)} />
          <Route path="book" element={only(['patient'], <BookAmbulance />)} />
          <Route path="map" element={only(['patient', 'crew'], <LiveMap />)} />
          <Route path="hospital" element={only(['hospital'], <HospitalDashboard />)} />
          <Route path="family" element={only(['family', 'crew'], <FamilyTracking />)} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}