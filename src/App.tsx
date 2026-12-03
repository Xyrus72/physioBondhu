import React from 'react';
import { AuthPortal } from './components/AuthPortal';
import { PatientPanel } from './components/PatientPanel';
import { TherapistDashboard } from './components/TherapistDashboard';
import { PhysioProvider, usePhysio } from './context/PhysioContext';

const AppRouter: React.FC = () => {
  const { role } = usePhysio();

  if (role === 'patient') {
    return <PatientPanel />;
  }
  if (role === 'therapist') {
    return <TherapistDashboard />;
  }
  return <AuthPortal />;
};

export function App() {
  return (
    <PhysioProvider>
      <AppRouter />
    </PhysioProvider>
  );
}

export default App;
