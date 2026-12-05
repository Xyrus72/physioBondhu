import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  Dumbbell,
  History,
  LayoutDashboard,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import { ExerciseTemplate } from '../types/physio';
import { ExerciseDemoSvg } from './ExerciseDemoSvg';
import { PrintableQrCard } from './PrintableQrCard';

type DashboardSection =
  | 'overview'
  | 'patients'
  | 'exercises'
  | 'plan'
  | 'history'
  | 'safety'
  | 'technical'
  | 'followup'
  | 'qrcard';

const NAV_ITEMS: {
  id: DashboardSection;
  labelEn: string;
  labelBn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', labelEn: '1. Overview', labelBn: '১. সারসংক্ষেপ (Overview)', icon: LayoutDashboard },
  { id: 'patients', labelEn: '2. Patient Management', labelBn: '২. রোগী ব্যবস্থাপনা', icon: Users },
  { id: 'exercises', labelEn: '3. Exercise Management', labelBn: '৩. ব্যায়াম ও টেমপ্লেট', icon: Dumbbell },
  { id: 'plan', labelEn: '4. Rehabilitation Plan', labelBn: '৪. পুনর্বাসন পরিকল্পনা', icon: ClipboardList },
  { id: 'history', labelEn: '5. Session History', labelBn: '৫. সেশন ইতিহাস', icon: History },
  { id: 'safety', labelEn: '6. Patient Safety Reports', labelBn: '৬. নিরাপত্তা রিপোর্ট', icon: ShieldAlert },
  { id: 'technical', labelEn: '7. Technical Monitoring', labelBn: '৭. ক্যামেরা ও টেক লগ', icon: CameraOff },
  { id: 'followup', labelEn: '8. Follow-up Prioritization', labelBn: '৮. ফলো-আপ অগ্রাধিকার', icon: BellRing },
  { id: 'qrcard', labelEn: '9. Printable QR Cards', labelBn: '৯. প্রিন্টেবল QR কার্ড', icon: QrCode },
];

export const TherapistDashboard: React.FC = () => {
  const {
    therapist,
    patients,
    templates,
    sessions,
    safetyReports,
    techEvents,
    language,
    registerPatient,
    updatePatientPlanItem,
    updateExerciseTemplate,
    resolveSafetyReport,
    markSessionReviewed,
    resetDemoData,
  } = usePhysio();
  const bn = language === 'bn';

  const [section, setSection] = useState<DashboardSection>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? 'PB-1042');
  const [selectedTemplateId, setSelectedTemplateId] = useState<ExerciseTemplate['id']>('seated-knee-extension');
  const [sessionFilter, setSessionFilter] = useState<string>('all');
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  // Register patient modal state
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNameBn, setNewNameBn] = useState('');
  const [newAge, setNewAge] = useState('45');
  const [newPhone, setNewPhone] = useState('+880 17');
  const [newConditionEn, setNewConditionEn] = useState('');
  const [newCaregiver, setNewCaregiver] = useState('');

  const openSafetyCount = safetyReports.filter((r) => r.status === 'open').length;

  const selectedPatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0];
  const selectedTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0];

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.conditionEn.toLowerCase().includes(q)
    );
  }, [patients, searchQuery]);

  const filteredSessions = useMemo(() => {
    if (sessionFilter === 'all') return sessions;
    return sessions.filter((s) => s.status === sessionFilter);
  }, [sessions, sessionFilter]);

  // Follow-up Prioritization Signals (transparent heuristic, not clinical prediction)
  const followupQueue = useMemo(() => {
    return patients
      .map((p) => {
        const pSessions = sessions.filter((s) => s.patientId === p.id);
        const missedCount = pSessions.filter((s) => s.status === 'missed').length;
        const openPain = safetyReports.filter(
          (r) => r.patientId === p.id && r.status === 'open'
        ).length;
        const techCount = techEvents.filter((t) => t.patientId === p.id).length;

        const signals: string[] = [];
        let score = 0;
        if (openPain > 0 || p.safetyHoldActive) {
          score += 50;
          signals.push('Open pain/discomfort report (Safety Hold active)');
        }
        if (missedCount >= 2) {
          score += 30;
          signals.push(`${missedCount} missed sessions`);
        } else if (missedCount === 1) {
          score += 12;
          signals.push('1 missed session');
        }
        if (techCount >= 2) {
          score += 20;
          signals.push(`${techCount} camera/lighting failures`);
        } else if (techCount === 1) {
          score += 8;
          signals.push('1 technical prompt');
        }

        const priority: 'High' | 'Medium' | 'Routine' =
          score >= 45 ? 'High' : score >= 20 ? 'Medium' : 'Routine';

        return { patient: p, score, priority, signals, missedCount, techCount, openPain };
      })
      .sort((a, b) => b.score - a.score);
  }, [patients, sessions, safetyReports, techEvents]);

  const completedSessionsCount = sessions.filter((s) => s.status === 'completed').length;
  const totalScheduledOrLogged = sessions.length || 1;
  const adherencePct = Math.round((completedSessionsCount / totalScheduledOrLogged) * 100);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newConditionEn.trim()) return;
    const created = registerPatient({
      name: newName.trim(),
      nameBn: newNameBn.trim() || newName.trim(),
      age: Number(newAge) || 40,
      phone: newPhone.trim(),
      conditionEn: newConditionEn.trim(),
      conditionBn: newConditionEn.trim(),
      caregiverName: newCaregiver.trim() || undefined,
    });
    setSelectedPatientId(created.id);
    setShowAddPatient(false);
    setNewName('');
    setNewNameBn('');
    setNewConditionEn('');
    setNewCaregiver('');
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="print:hidden hidden lg:flex lg:w-72 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] bg-slate-900 text-slate-200 flex-col justify-between shrink-0 overflow-y-auto">
        <div>
          <div className="p-5 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-bold text-white leading-tight font-bangla">
                  {bn ? 'থেরাপিস্ট পোর্টাল' : 'Therapist Portal'}
                </h1>
                <p className="text-[11px] text-teal-400 font-semibold font-bangla">
                  {bn ? 'ক্লিনিক্যাল নিয়ন্ত্রণ' : 'Clinical Governance'}
                </p>
              </div>
              <span className="text-[11px] font-mono text-teal-300 bg-teal-500/15 px-2 py-0.5 rounded-full">
                {therapist.bpaRegNo}
              </span>
            </div>
            <div className="mt-3 p-3 rounded-xl bg-slate-800/80 text-xs">
              <p className="font-bold text-white">{therapist.name}</p>
              <p className="text-slate-400">{therapist.credentials}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map(({ id, labelEn, labelBn, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  onClick={() => setSection(id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer font-bangla ${
                    active
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {bn ? labelBn : labelEn}
                  </span>
                  {id === 'safety' && openSafetyCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {openSafetyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={resetDemoData}
            className="w-full py-2.5 px-3 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Local Demo Data
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-5 lg:p-8 max-w-7xl w-full space-y-5 print:p-0">
        {/* Mobile Section Switcher */}
        <div className="print:hidden lg:hidden flex gap-1.5 overflow-x-auto pb-1">
          {NAV_ITEMS.map(({ id, labelEn, labelBn, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer font-bangla ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {bn ? labelBn : labelEn}
                {id === 'safety' && openSafetyCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px]">
                    {openSafetyCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {/* Top Clinical Governance Notice */}
        <div className="print:hidden bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-bangla">
            <Stethoscope className="w-4 h-4 text-teal-700" />
            <span>
              <strong>{bn ? 'ক্লিনিক্যাল নিয়ন্ত্রণ:' : 'Clinical Control:'}</strong>{' '}
              {bn
                ? 'সমস্ত পুনর্বাসন পরিকল্পনা, জয়েন্টের কোণ ও নিরাপত্তা ছাড়পত্র শুধুমাত্র ফিজিওথেরাপিস্টের নিয়ন্ত্রণে থাকে। AI নিজে থেকে পরিকল্পনা পরিবর্তন করে না।'
                : 'All rehabilitation plans, angle parameters, and safety clearances remain strictly physiotherapist-controlled. AI never modifies plans automatically.'}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-400">{therapist.clinicName}</span>
        </div>

        {/* 1. OVERVIEW */}
        {section === 'overview' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
              {bn ? 'ক্লিনিক্যাল সারসংক্ষেপ (Overview)' : 'Clinical Overview'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase font-bangla">
                  {bn ? 'নিবন্ধিত রোগী' : 'Assigned Patients'}
                </p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">{patients.length}</p>
                <p className="text-xs text-teal-700 mt-1 font-semibold">Knee Rehab MVP Cohort</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase font-bangla">
                  {bn ? 'সম্পন্ন সেশন' : 'Completed Sessions'}
                </p>
                <p className="text-3xl font-extrabold text-teal-700 mt-1">{completedSessionsCount}</p>
                <p className="text-xs text-slate-500 mt-1">{adherencePct}% completion rate</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase font-bangla">
                  {bn ? 'অপেক্ষমাণ নিরাপত্তা সতর্কতা' : 'Open Safety Alerts'}
                </p>
                <p className={`text-3xl font-extrabold mt-1 ${openSafetyCount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {openSafetyCount}
                </p>
                <button
                  onClick={() => setSection('safety')}
                  className="text-xs text-red-600 font-bold hover:underline mt-1 cursor-pointer font-bangla"
                >
                  {bn ? 'নিরাপত্তা রিপোর্ট দেখুন →' : 'Review Safety Reports →'}
                </button>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase font-bangla">
                  {bn ? 'ক্যামেরা / টেক ইভেন্ট' : 'Camera/Tech Events'}
                </p>
                <p className="text-3xl font-extrabold text-amber-600 mt-1">{techEvents.length}</p>
                <button
                  onClick={() => setSection('technical')}
                  className="text-xs text-amber-700 font-bold hover:underline mt-1 cursor-pointer font-bangla"
                >
                  {bn ? 'টেক লগ দেখুন →' : 'Inspect Detection Logs →'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Follow-up Priority Snapshot */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 font-bangla">
                    {bn ? 'পর্যালোচনার জন্য নির্ধারিত রোগী' : 'Patients Flagged for Review'}
                  </h3>
                  <button
                    onClick={() => setSection('followup')}
                    className="text-xs font-bold text-teal-700 hover:underline cursor-pointer font-bangla"
                  >
                    {bn ? 'সম্পূর্ণ তালিকা →' : 'Full Queue →'}
                  </button>
                </div>
                <div className="space-y-2.5">
                  {followupQueue.map((item) => (
                    <div
                      key={item.patient.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {item.patient.name}{' '}
                          <span className="text-xs font-mono text-slate-500">({item.patient.id})</span>
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {item.signals.length > 0 ? item.signals.join(' • ') : 'On track — no alerts'}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                          item.priority === 'High'
                            ? 'bg-red-100 text-red-700'
                            : item.priority === 'Medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.priority}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 font-bangla">
                    {bn ? 'সাম্প্রতিক হোম সেশন' : 'Recent Home Sessions'}
                  </h3>
                  <button
                    onClick={() => setSection('history')}
                    className="text-xs font-bold text-teal-700 hover:underline cursor-pointer font-bangla"
                  >
                    {bn ? 'সব সেশন →' : 'All Sessions →'}
                  </button>
                </div>
                <div className="space-y-2.5">
                  {sessions.slice(0, 4).map((ses) => (
                    <div
                      key={ses.id}
                      className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {ses.patientName} — {ses.exerciseNameEn}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          Reps: {ses.completedReps}/{ses.prescribedReps} • Confidence: {ses.avgConfidence}%
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          ses.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ses.status === 'stopped_safety'
                            ? 'bg-red-50 text-red-700'
                            : ses.status === 'missed'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {ses.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PATIENT MANAGEMENT */}
        {section === 'patients' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
                {bn ? 'রোগী ব্যবস্থাপনা (Patient Management)' : 'Patient Management'}
              </h2>
              <button
                onClick={() => setShowAddPatient(!showAddPatient)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer font-bangla"
              >
                <UserPlus className="w-4 h-4" />{' '}
                {bn ? 'নতুন রোগী নিবন্ধন করুন' : 'Register New Patient'}
              </button>
            </div>

            {showAddPatient && (
              <form
                onSubmit={handleRegisterSubmit}
                className="bg-white rounded-2xl border border-teal-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 shadow-sm"
              >
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Patient Full Name (English)*"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  value={newNameBn}
                  onChange={(e) => setNewNameBn(e.target.value)}
                  placeholder="রোগীর নাম (বাংলা)"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-bangla"
                />
                <input
                  type="number"
                  value={newAge}
                  onChange={(e) => setNewAge(e.target.value)}
                  placeholder="Age"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone (+880...)"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  required
                  value={newConditionEn}
                  onChange={(e) => setNewConditionEn(e.target.value)}
                  placeholder="Clinical Diagnosis / Rehab Focus*"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  value={newCaregiver}
                  onChange={(e) => setNewCaregiver(e.target.value)}
                  placeholder="Caregiver Name (Optional)"
                  className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPatient(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Create Patient Profile
                  </button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by patient name, ID (PB-1042), or diagnosis..."
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPatients.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono font-bold text-teal-700">{p.id}</span>
                      <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                      <p className="text-xs text-slate-500 font-bangla">{p.nameBn} • Age {p.age}</p>
                    </div>
                    {p.safetyHoldActive && (
                      <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                        Safety Hold
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl">
                    {p.conditionEn}
                  </p>
                  <div className="text-xs text-slate-500 space-y-1">
                    <p>Caregiver: {p.caregiverName || 'Self-managed'}</p>
                    <p>Consent: {p.consentGiven ? `Verified (${p.consentDate})` : 'Pending'}</p>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        setSelectedPatientId(p.id);
                        setSection('plan');
                      }}
                      className="flex-1 py-2 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-bold cursor-pointer"
                    >
                      Edit Rehab Plan
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPatientId(p.id);
                        setSection('qrcard');
                      }}
                      className="py-2 px-3 rounded-xl border border-teal-200 bg-white hover:bg-teal-50 text-teal-800 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                      title="Print QR Card"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Print QR
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. EXERCISE MANAGEMENT (TEMPLATES & DEMONSTRATIONS) */}
        {section === 'exercises' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
              {bn
                ? 'ব্যায়াম ও অনুমোদিত মুভমেন্ট টেমপ্লেট'
                : 'Exercise Management & Approved Movement Templates'}
            </h2>

            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTemplateId(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition flex items-center gap-1.5 ${
                    selectedTemplateId === t.id
                      ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-bangla">{bn ? t.nameBn : t.nameEn}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                      selectedTemplateId === t.id
                        ? 'bg-teal-600 text-teal-50'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {t.cameraView} • {t.difficulty}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 font-bangla">
                      {bn
                        ? `অনুমোদিত ডেমো — ${selectedTemplate.nameBn}`
                        : `Approved Demonstration — ${selectedTemplate.nameEn}`}
                    </h3>
                    <p className="text-xs text-slate-500 font-bangla">
                      {bn ? selectedTemplate.nameEn : selectedTemplate.nameBn}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-bangla">
                    {bn ? `অনুমোদিত ${selectedTemplate.lastApprovedDate}` : `Approved ${selectedTemplate.lastApprovedDate}`}
                  </span>
                </div>
                <ExerciseDemoSvg
                  exerciseId={selectedTemplate.id}
                  startAngle={selectedTemplate.movementParams.startAngle}
                  targetAngle={selectedTemplate.movementParams.targetAngle}
                />
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1.5">
                  <div className="flex flex-wrap gap-2 pb-1">
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                      {bn ? 'ক্যামেরা:' : 'Camera:'} {selectedTemplate.cameraView}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                      {bn ? 'কঠিনতা:' : 'Difficulty:'} {selectedTemplate.difficulty}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 font-bold">
                      {bn ? 'জয়েন্ট:' : 'Joint:'} {selectedTemplate.movementParams.trackedJoint}
                    </span>
                  </div>
                  <p>
                    <strong className="font-bangla">
                      {bn ? 'পরিমাপকৃত তথ্য:' : 'Measured Metrics:'}
                    </strong>{' '}
                    <span className="font-bangla">
                      {bn ? selectedTemplate.measuredMetricsBn : selectedTemplate.measuredMetricsEn}
                    </span>
                  </p>
                  <p>
                    <strong className="font-bangla">
                      {bn ? 'প্রয়োজনীয় ল্যান্ডমার্ক:' : 'Required Landmarks:'}
                    </strong>{' '}
                    {selectedTemplate.requiredLandmarks.join(', ')}
                  </p>
                  <p>
                    <strong className="font-bangla">
                      {bn ? 'ক্যামেরা সেটআপ:' : 'Camera Setup:'}
                    </strong>{' '}
                    <span className="font-bangla">
                      {bn ? selectedTemplate.cameraGuideBn : selectedTemplate.cameraGuideEn}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 font-bangla">
                  <Sliders className="w-4 h-4 text-teal-700" />
                  {bn ? 'মুভমেন্ট টেমপ্লেট প্যারামিটার' : 'Movement Template Parameters'}
                </h3>

                <div className="grid grid-cols-2 gap-3 font-bangla">
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'শুরুর কোণ (°)' : 'Start Angle (°)'}
                    </label>
                    <input
                      type="number"
                      value={selectedTemplate.movementParams.startAngle}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            startAngle: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'লক্ষ্য কোণ (°)' : 'Target Angle (°)'}
                    </label>
                    <input
                      type="number"
                      value={selectedTemplate.movementParams.targetAngle}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            targetAngle: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'কোণ সহনশীলতা (±°)' : 'Angle Tolerance (±°)'}
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={25}
                      value={selectedTemplate.movementParams.toleranceDeg}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            toleranceDeg: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'ধরে রাখার সময় (সেকেন্ড)' : 'Hold Duration (sec)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={selectedTemplate.movementParams.holdSeconds}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            holdSeconds: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'উচ্চ কনফিডেন্স সীমা' : 'High Confidence Threshold'}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.6"
                      max="0.95"
                      value={selectedTemplate.movementParams.highConfidenceMin}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            highConfidenceMin: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      {bn ? 'মাঝারি কনফিডেন্স সীমা' : 'Medium Confidence Threshold'}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.3"
                      max="0.75"
                      value={selectedTemplate.movementParams.mediumConfidenceMin}
                      onChange={(e) =>
                        updateExerciseTemplate(selectedTemplate.id, {
                          movementParams: {
                            ...selectedTemplate.movementParams,
                            mediumConfidenceMin: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-600">Approved Bangla Voice Cues</p>
                  <div className="grid grid-cols-1 gap-2 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <div>
                      <span className="font-bold text-teal-800">High Confidence Cue:</span>{' '}
                      <span className="font-bangla">{selectedTemplate.approvedVoiceCues.goodRep.bn}</span> ({selectedTemplate.approvedVoiceCues.goodRep.romanized})
                    </div>
                    <div>
                      <span className="font-bold text-amber-800">Medium Confidence Cue:</span>{' '}
                      <span className="font-bangla">{selectedTemplate.approvedVoiceCues.adjustCamera.bn}</span> ({selectedTemplate.approvedVoiceCues.adjustCamera.romanized})
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">Low Confidence Pause:</span>{' '}
                      <span className="font-bangla">{selectedTemplate.approvedVoiceCues.lowConfidence.bn}</span> ({selectedTemplate.approvedVoiceCues.lowConfidence.romanized})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. REHABILITATION PLAN BUILDER */}
        {section === 'plan' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
                {bn ? 'রোগীর পুনর্বাসন পরিকল্পনা' : 'Patient Rehabilitation Plan'}
              </h2>
              <select
                value={selectedPatient.id}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 cursor-pointer"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-950">
              <div>
                <strong>Active Patient:</strong> {selectedPatient.name} ({selectedPatient.conditionEn})
              </div>
              <span>Changes made here update the Patient Panel immediately.</span>
            </div>

            <div className="space-y-4">
              {selectedPatient.plan.map((item) => {
                const tpl = templates.find((t) => t.id === item.templateId);
                if (!tpl) return null;
                return (
                  <div
                    key={tpl.id}
                    className={`bg-white rounded-2xl border p-5 space-y-4 transition ${
                      item.enabled ? 'border-slate-200 shadow-xs' : 'border-slate-200 opacity-70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">
                          {tpl.nameEn}{' '}
                          <span className="font-bangla text-sm text-teal-700">({tpl.nameBn})</span>
                        </h3>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              enabled: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-teal-700"
                        />
                        {item.enabled ? 'Assigned to Patient' : 'Disabled'}
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Prescribed Reps
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={item.prescribedReps}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              prescribedReps: Number(e.target.value),
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Prescribed Sets
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={item.prescribedSets}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              prescribedSets: Number(e.target.value),
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Sessions / Week
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={7}
                          value={item.sessionsPerWeek}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              sessionsPerWeek: Number(e.target.value),
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Target Angle (°)
                        </label>
                        <input
                          type="number"
                          value={item.customTargetAngle}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              customTargetAngle: Number(e.target.value),
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Patient Instructions / Precautions (Bangla)
                        </label>
                        <input
                          value={item.therapistNotesBn}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              therapistNotesBn: e.target.value,
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bangla"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 block mb-1">
                          Clinical Notes (English)
                        </label>
                        <input
                          value={item.therapistNotesEn}
                          onChange={(e) =>
                            updatePatientPlanItem(selectedPatient.id, tpl.id, {
                              therapistNotesEn: e.target.value,
                            })
                          }
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. SESSION HISTORY */}
        {section === 'history' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
                {bn ? 'সেশন ইতিহাস (Session History)' : 'Session History'}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'completed', 'partial', 'missed', 'stopped_safety'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setSessionFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer border ${
                      sessionFilter === st
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Patient</th>
                    <th className="py-3.5 px-4">Exercise</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Reps</th>
                    <th className="py-3.5 px-4">Peak Angle</th>
                    <th className="py-3.5 px-4">Avg Conf.</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSessions.map((ses) => (
                    <tr key={ses.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {ses.patientName}
                        <span className="block text-[11px] font-mono font-normal text-slate-500">
                          {ses.patientId}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">{ses.exerciseNameEn}</td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {new Date(ses.date).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-bold">
                        {ses.completedReps}/{ses.prescribedReps}
                      </td>
                      <td className="py-3.5 px-4">{ses.peakAngleDeg}°</td>
                      <td className="py-3.5 px-4">{ses.avgConfidence}%</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold ${
                            ses.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : ses.status === 'stopped_safety'
                              ? 'bg-red-50 text-red-700'
                              : ses.status === 'missed'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ses.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {ses.therapistReviewed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed
                          </span>
                        ) : (
                          <button
                            onClick={() => markSessionReviewed(ses.id, 'Reviewed by therapist')}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 font-bold cursor-pointer"
                          >
                            Mark Reviewed
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. PATIENT SAFETY REPORTS */}
        {section === 'safety' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
              {bn ? 'রোগীর নিরাপত্তা ও ব্যথার রিপোর্ট' : 'Patient Safety & Discomfort Reports'}
            </h2>

            {safetyReports.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No safety events recorded.
              </div>
            ) : (
              <div className="space-y-4">
                {safetyReports.map((rep) => (
                  <div
                    key={rep.id}
                    className={`bg-white rounded-2xl border-2 p-5 space-y-4 ${
                      rep.status === 'open' ? 'border-red-300' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-base">
                            {rep.patientName} ({rep.patientId})
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700 capitalize">
                            {rep.severity} discomfort
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Exercise: {rep.exerciseNameEn} • {new Date(rep.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          rep.status === 'open'
                            ? 'bg-red-600 text-white'
                            : rep.status === 'follow_up_scheduled'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {rep.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-800 font-bangla">
                      <strong>Patient Note:</strong> {rep.patientNote}
                    </div>

                    {rep.status !== 'cleared' ? (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input
                          value={resolutionNotes[rep.id] ?? ''}
                          onChange={(e) =>
                            setResolutionNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                          }
                          placeholder="Add therapist clinical review note..."
                          className="flex-1 min-w-[220px] border border-slate-200 rounded-xl px-3 py-2 text-xs"
                        />
                        <button
                          onClick={() =>
                            resolveSafetyReport(
                              rep.id,
                              'follow_up_scheduled',
                              resolutionNotes[rep.id] || 'Tele-rehab phone call scheduled.'
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Schedule Follow-up
                        </button>
                        <button
                          onClick={() =>
                            resolveSafetyReport(
                              rep.id,
                              'cleared',
                              resolutionNotes[rep.id] || 'Cleared to resume modified plan.'
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                        >
                          Clear Safety Hold & Resume
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-800 font-semibold">
                        ✓ Resolved: {rep.therapistResolutionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. TECHNICAL MONITORING */}
        {section === 'technical' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
              {bn
                ? 'কারিগরি পর্যবেক্ষণ (ক্যামেরা ও ডিটেকশন নির্ভরযোগ্যতা)'
                : 'Technical Monitoring (Camera & Detection Reliability)'}
            </h2>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Patient</th>
                    <th className="py-3.5 px-4">Exercise</th>
                    <th className="py-3.5 px-4">Issue Type</th>
                    <th className="py-3.5 px-4">Detail</th>
                    <th className="py-3.5 px-4">Confidence</th>
                    <th className="py-3.5 px-4">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {techEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {ev.patientName} ({ev.patientId})
                      </td>
                      <td className="py-3.5 px-4">{ev.exerciseNameEn}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-bold">
                          {ev.issueType.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{ev.detail}</td>
                      <td className="py-3.5 px-4 font-mono font-bold">{ev.confidenceScore}%</td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {new Date(ev.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. FOLLOW-UP PRIORITIZATION */}
        {section === 'followup' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 font-bangla">
                {bn ? 'ফলো-আপ অগ্রাধিকার তালিকা' : 'Follow-up Prioritization'}
              </h2>
              <p className="text-xs text-slate-500 mt-1 font-bangla">
                {bn
                  ? 'এগুলো সেশন অনুপস্থিতি, ব্যথার রিপোর্ট ও ক্যামেরা সমস্যার উপর ভিত্তি করে সংকেত—স্বয়ংক্রিয় মেডিকেল ঝুঁকি পূর্বাভাস নয়। চূড়ান্ত সিদ্ধান্ত ফিজিওথেরাপিস্ট নেবেন।'
                  : 'Rule-based activity signals (missed sessions, discomfort reports, repeated camera failures) — not automatic medical risk predictions. The physiotherapist decides clinical action.'}
              </p>
            </div>

            <div className="space-y-3">
              {followupQueue.map(({ patient, priority, signals, missedCount, techCount, openPain }) => (
                <div
                  key={patient.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                          priority === 'High'
                            ? 'bg-red-100 text-red-700'
                            : priority === 'Medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {priority} Priority
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">
                        {patient.name} ({patient.id})
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600">{patient.conditionEn} • Phone: {patient.phone}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {signals.length > 0 ? (
                        signals.map((sig, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            {sig}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-700 font-semibold">
                          No follow-up flags detected
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <div className="text-right mr-3 text-slate-500">
                      <p>Open Safety: <strong>{openPain}</strong></p>
                      <p>Missed: <strong>{missedCount}</strong> • Tech: <strong>{techCount}</strong></p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedPatientId(patient.id);
                        setSection(openPain > 0 ? 'safety' : 'plan');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer"
                    >
                      {openPain > 0 ? 'Review Safety Event' : 'Adjust Rehab Plan'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* 9. PRINTABLE QR EXERCISE CARDS */}
        {section === 'qrcard' && (
          <PrintableQrCard defaultPatientId={selectedPatient.id} />
        )}
      </main>
    </div>
  );
};
