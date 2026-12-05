import React from 'react';
import { Languages, LogOut, Stethoscope, UserCheck } from 'lucide-react';
import { AuthPortal } from './components/AuthPortal';
import { PatientPanel } from './components/PatientPanel';
import { TherapistDashboard } from './components/TherapistDashboard';
import { PhysioProvider, usePhysio } from './context/PhysioContext';

const GlobalTopBar: React.FC = () => {
  const { role, setRole, activePatient, therapist, language, setLanguage } = usePhysio();

  if (role === null) return null;

  return (
    <div className="print:hidden sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-700 text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
            PB
          </div>
          <div>
            <span className="font-extrabold text-slate-900 text-sm block leading-none">
              PhysioBondhu
            </span>
            <span className="text-[11px] text-teal-700 font-bangla font-semibold">
              ফিজিওবন্ধু
            </span>
          </div>
        </div>

        {/* Language Switcher + Active Panel Badge + Logout */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* English <-> Bangla Language Toggle (Available in Both Panels) */}
          <div
            className="inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200"
            role="group"
            aria-label="Language Switcher"
          >
            <button
              onClick={() => setLanguage('bn')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold font-bangla cursor-pointer transition ${
                language === 'bn'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Languages className="w-3 h-3 hidden sm:inline" />
              বাংলা
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                language === 'en'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          {role === 'patient' ? (
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" />
              <span className="font-bangla">
                {language === 'bn' ? activePatient.nameBn : activePatient.name}
              </span>
              <span className="font-mono text-[11px] opacity-75">({activePatient.id})</span>
            </span>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold">
              <Stethoscope className="w-3.5 h-3.5 text-teal-400" />
              <span>{therapist.name}</span>
            </span>
          )}

          <button
            onClick={() => setRole(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="font-bangla">
              {language === 'bn' ? 'লগআউট' : 'Logout'}
            </span>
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
