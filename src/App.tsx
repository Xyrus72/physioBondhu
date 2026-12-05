import React from 'react';
import { Home, ShieldAlert, Stethoscope, UserCheck } from 'lucide-react';
import { AuthPortal } from './components/AuthPortal';
import { PatientPanel } from './components/PatientPanel';
import { TherapistDashboard } from './components/TherapistDashboard';
import { PhysioProvider, usePhysio } from './context/PhysioContext';

const GlobalTopBar: React.FC = () => {
  const { role, setRole, activePatient, safetyReports } = usePhysio();

  if (role === null) return null;

  const openSafetyCount = safetyReports.filter((r) => r.status === 'open').length;

  return (
    <div className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Brand + Back to Portal */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setRole(null)}
            className="flex items-center gap-2 text-left group cursor-pointer"
            title="Return to Login Portal"
          >
            <div className="w-8 h-8 rounded-xl bg-teal-700 group-hover:bg-teal-800 text-white flex items-center justify-center font-extrabold text-xs shadow-xs transition">
              PB
            </div>
            <div className="hidden sm:block">
              <span className="font-extrabold text-slate-900 text-sm block leading-none">
                PhysioBondhu
              </span>
              <span className="text-[11px] text-teal-700 font-bangla font-semibold">
                ফিজিওবন্ধু
              </span>
            </div>
          </button>

          <button
            onClick={() => setRole(null)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Portal</span>
          </button>
        </div>

        {/* Center/Right Panel Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setRole('patient')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              role === 'patient'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Patient</span>
            <span className="hidden md:inline font-normal opacity-80">
              ({activePatient.id})
            </span>
          </button>

          <button
            onClick={() => setRole('therapist')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              role === 'therapist'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Therapist</span>
            {openSafetyCount > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-extrabold">
                <ShieldAlert className="w-2.5 h-2.5" />
                {openSafetyCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const AppRouter: React.FC = () => {
  const { role } = usePhysio();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <GlobalTopBar />
      <div className="flex-1">
        {role === 'patient' ? (
          <PatientPanel />
        ) : role === 'therapist' ? (
          <TherapistDashboard />
        ) : (
          <AuthPortal />
        )}
      </div>
    </div>
  );
};

export function App() {
  return (
    <PhysioProvider>
      <AppRouter />
    </PhysioProvider>
  );
}

export default App;
