import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HeartHandshake,
  History,
  Lock,
  Mic,
  Play,
  ShieldCheck,
  Trash2,
  UserCheck,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import { ExerciseTemplate } from '../types/physio';
import { speakVoiceCue } from '../utils/voiceEngine';
import { ExerciseDemoSvg } from './ExerciseDemoSvg';
import { LivePoseSession } from './LivePoseSession';
import { PatientChatbot } from './PatientChatbot';
import { VoiceWaveOrb } from './VoiceWaveOrb';

type PatientTab = 'exercises' | 'history' | 'privacy';

export const PatientPanel: React.FC = () => {
  const {
    activePatient,
    patients,
    setActivePatientId,
    templates,
    sessions,
    caregiverMode,
    setCaregiverMode,
    language,
    updatePatientConsent,
    deletePatientSessionData,
    deepLinkExerciseId,
    setDeepLinkExerciseId,
  } = usePhysio();

  const bn = language === 'bn';

  const [tab, setTab] = useState<PatientTab>('exercises');
  const [selectedExerciseId, setSelectedExerciseId] = useState<ExerciseTemplate['id'] | null>(null);
  const [inLiveSession, setInLiveSession] = useState(false);
  const [demoReplayKey, setDemoReplayKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [caregiverChecks, setCaregiverChecks] = useState({
    chair: false,
    distance: false,
    lighting: false,
  });
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (deepLinkExerciseId) {
      setTab('exercises');
      setInLiveSession(false);
      setSelectedExerciseId(deepLinkExerciseId);
      setDeepLinkExerciseId(null);
    }
  }, [deepLinkExerciseId, setDeepLinkExerciseId]);

  const patientSessions = sessions.filter((s) => s.patientId === activePatient.id);
  const completedCount = patientSessions.filter((s) => s.status === 'completed').length;
  const totalReps = patientSessions.reduce((acc, s) => acc + s.completedReps, 0);

  const enabledPlanItems = activePatient.plan.filter((item) => item.enabled);

  const selectedTemplate = selectedExerciseId
    ? templates.find((t) => t.id === selectedExerciseId) ?? null
    : null;
  const selectedPlanItem = selectedExerciseId
    ? activePatient.plan.find((p) => p.templateId === selectedExerciseId) ?? null
    : null;

  const orbPromptText = bn
    ? `স্বাগতম ${activePatient.nameBn}। আজ আপনার ${enabledPlanItems.length}টি ব্যায়াম নির্ধারিত আছে। যেকোনো ব্যায়াম বেছে নিয়ে ধীরে ধীরে শুরু করুন এবং ব্যথা হলে লাল বাটনে চাপ দিন।`
    : `Welcome ${activePatient.name}. You have ${enabledPlanItems.length} assigned exercises today. Select any exercise to watch the demo and start safely.`;

  if (inLiveSession && selectedTemplate && selectedPlanItem) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-6 pb-20">
        <LivePoseSession
          template={selectedTemplate}
          planItem={selectedPlanItem}
          onBackToDemo={() => setInLiveSession(false)}
          onViewHistory={() => {
            setInLiveSession(false);
            setSelectedExerciseId(null);
            setTab('history');
          }}
          onExit={() => {
            setInLiveSession(false);
            setSelectedExerciseId(null);
          }}
        />
        <PatientChatbot />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-24 space-y-6">
      {/* Top Patient Banner */}
      <header className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              {activePatient.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 font-bangla">
                  {bn ? `স্বাগতম, ${activePatient.nameBn}` : `Welcome, ${activePatient.name}`}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 text-slate-700">
                  {activePatient.id}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <WifiOff className="w-3 h-3" /> {bn ? 'অফলাইন প্রস্তুত' : 'Offline Ready'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-bangla">
                {bn ? 'তত্ত্বাবধায়ক থেরাপিস্ট:' : 'Assigned Therapist:'}{' '}
                <strong className="text-slate-700">{activePatient.assignedTherapistName}</strong> •{' '}
                {activePatient.clinicName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activePatient.id}
              onChange={(e) => {
                setActivePatientId(e.target.value);
                setSelectedExerciseId(null);
                setInLiveSession(false);
              }}
              className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700 cursor-pointer"
              title="Switch Demo Patient"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {bn ? p.nameBn : p.name} ({p.id}) {p.safetyHoldActive ? '⚠ Hold' : ''}
                </option>
              ))}
            </select>

            <button
              onClick={() => setCaregiverMode(!caregiverMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition font-bangla ${
                caregiverMode
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              {bn ? 'সহায়ক মোড' : 'Caregiver Mode'}
            </button>
          </div>
        </div>

        {/* Caregiver Mode Helper Card with Interactive Checklist */}
        {caregiverMode && (
          <div className="mt-4 p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-sky-950 font-bangla">
                <HeartHandshake className="w-5 h-5 text-sky-700 shrink-0" />
                <span className="font-bold">
                  {bn
                    ? `কেয়ারগিভার প্রস্তুতি চেকলিস্ট (${activePatient.caregiverName || 'পরিবারের সদস্য'})`
                    : `Caregiver Setup Checklist (${activePatient.caregiverName || 'Family Helper'})`}
                </span>
              </div>
              <button
                onClick={() =>
                  speakVoiceCue(
                    bn
                      ? 'রোগীকে আরামদায়ক চেয়ার বা বিছানায় বসান। ফোনটি চার থেকে পাঁচ ফুট দূরে পাশ থেকে রাখুন এবং ঘরে পর্যাপ্ত আলো নিশ্চিত করুন।'
                      : 'Seat the patient comfortably. Place the phone 4 to 5 feet away from the side and ensure good lighting.',
                    language,
                    false
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> {bn ? 'শুনুন' : 'Listen'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bangla">
              {[
                {
                  key: 'chair' as const,
                  labelBn: 'চেয়ার / বিছানা স্থির আছে',
                  labelEn: 'Chair / bed is stable',
                },
                {
                  key: 'distance' as const,
                  labelBn: 'ফোন ৪–৫ ফুট দূরে রাখা',
                  labelEn: 'Phone placed 4–5 ft away',
                },
                {
                  key: 'lighting' as const,
                  labelBn: 'ঘরে পর্যাপ্ত আলো আছে',
                  labelEn: 'Room lighting is adequate',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                    caregiverChecks[item.key]
                      ? 'bg-white border-teal-400 text-teal-900 font-bold'
                      : 'bg-white/60 border-sky-200 text-sky-950'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={caregiverChecks[item.key]}
                    onChange={(e) =>
                      setCaregiverChecks((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="accent-teal-700 w-4 h-4"
                  />
                  <span>{bn ? item.labelBn : item.labelEn}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Safety Hold Alert */}
        {activePatient.safetyHoldActive && (
          <div className="mt-4 p-4 rounded-2xl bg-red-50 border-2 border-red-200 flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-red-900 font-bangla text-sm">
                {bn
                  ? 'থেরাপিস্টের পর্যালোচনা প্রয়োজন — ব্যায়াম সাময়িকভাবে স্থগিত'
                  : 'Physiotherapist Review Required — Exercises Paused'}
              </h3>
              <p className="text-xs text-red-800 mt-1">
                {activePatient.safetyHoldReason ||
                  'Pain/discomfort was reported. Your physiotherapist must review before resuming exercises.'}
              </p>
            </div>
          </div>
        )}
      </header>

      {/* Round Sine-Wave AI Voice Assistant Orb */}
      {!selectedTemplate && (
        <VoiceWaveOrb
          promptText={orbPromptText}
          language={language}
          titleBn="ফিজিওবন্ধু এআই ভয়েস অ্যাসিস্ট্যান্ট"
          titleEn="PhysioBondhu AI Voice Assistant"
          subtitleBn="আপনার আজকের ব্যায়ামের নির্দেশনা শুনতে গোল সাইন-ওয়েভ বাটনে চাপ দিন"
          subtitleEn="Tap the circular sine-wave orb to hear today's rehabilitation guidance"
        />
      )}

      {/* Navigation Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
        <button
          onClick={() => {
            setTab('exercises');
            setSelectedExerciseId(null);
          }}
          className={`py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition ${
            tab === 'exercises'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span className="font-bangla">{bn ? 'আমার ব্যায়াম' : 'My Exercises'}</span>
        </button>
        <button
          onClick={() => setTab('history')}
          className={`py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition ${
            tab === 'history'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <History className="w-4 h-4" />
          <span className="font-bangla">{bn ? 'ইতিহাস ও অগ্রগতি' : 'History'}</span>
        </button>
        <button
          onClick={() => setTab('privacy')}
          className={`py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition ${
            tab === 'privacy'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span className="font-bangla">{bn ? 'নিরাপত্তা ও সম্মতি' : 'Privacy & Consent'}</span>
        </button>
      </div>

      {/* Centered Mic Button in the Middle of the Patient Panel (UI Placeholder) */}
      <div className="flex flex-col items-center justify-center py-2">
        <button
          type="button"
          aria-label={bn ? 'মাইক্রোফোন বাটন' : 'Microphone button'}
          className="w-16 h-16 rounded-full bg-teal-700 hover:bg-teal-800 text-white shadow-lg ring-4 ring-teal-500/25 flex items-center justify-center cursor-pointer transition transform hover:scale-105"
        >
          <Mic className="w-7 h-7" />
        </button>
        <span className="text-xs font-bold text-slate-500 font-bangla mt-2">
          {bn ? 'মাইক্রোফোন' : 'Mic'}
        </span>
      </div>

      {/* Tab 1: Exercises List OR Demonstration View */}
      {tab === 'exercises' && !selectedTemplate && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-bangla">
                {bn
                  ? 'থেরাপিস্ট অনুমোদিত হাঁটুর পুনর্বাসন পরিকল্পনা'
                  : 'Therapist-Approved Knee Rehabilitation Plan'}
              </h2>
              <p className="text-xs text-slate-500 font-bangla">
                {bn ? activePatient.conditionBn : activePatient.conditionEn} •{' '}
                {enabledPlanItems.length}{' '}
                {bn ? 'টি নির্ধারিত ব্যায়াম' : 'assigned exercises'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {enabledPlanItems.map((item) => {
              const tpl = templates.find((t) => t.id === item.templateId);
              if (!tpl) return null;
              return (
                <div
                  key={tpl.id}
                  className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-col justify-between shadow-sm hover:border-teal-400 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                        {item.prescribedReps} Reps × {item.prescribedSets} Sets
                      </span>
                      <span className="text-xs text-slate-500 font-semibold font-bangla">
                        {item.sessionsPerWeek} {bn ? 'দিন/সপ্তাহ' : 'days/wk'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900 font-bangla">
                        {bn ? tpl.nameBn : tpl.nameEn}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 font-bangla">
                        {bn ? tpl.nameEn : tpl.nameBn}
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 font-bangla leading-relaxed">
                      {bn ? tpl.descriptionBn : tpl.descriptionEn}
                    </p>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 font-bangla">
                      <strong className="text-teal-800">
                        {bn ? 'থেরাপিস্টের নোট:' : 'Therapist Note:'}
                      </strong>{' '}
                      {bn ? item.therapistNotesBn : item.therapistNotesEn}
                    </div>
                  </div>

                  <button
                    disabled={activePatient.safetyHoldActive}
                    onClick={() => setSelectedExerciseId(tpl.id)}
                    className={`mt-5 w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition font-bangla ${
                      activePatient.safetyHoldActive
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-teal-700 hover:bg-teal-800 text-white shadow-sm cursor-pointer'
                    }`}
                  >
                    {activePatient.safetyHoldActive ? (
                      <>
                        <Lock className="w-4 h-4" />{' '}
                        {bn ? 'থেরাপিস্ট রিভিউ বাকি' : 'Awaiting Therapist Review'}
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />{' '}
                        {bn ? 'ডেমো দেখুন ও শুরু করুন' : 'View Demo & Start'}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Demonstration Screen before Camera Setup */}
      {tab === 'exercises' && selectedTemplate && selectedPlanItem && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                onClick={() => setSelectedExerciseId(null)}
                className="text-xs font-bold text-teal-700 hover:underline mb-1 cursor-pointer font-bangla"
              >
                ← {bn ? 'ব্যায়াম তালিকায় ফিরুন' : 'Back to Exercise List'}
              </button>
              <h2 className="text-2xl font-bold text-slate-900 font-bangla">
                {bn
                  ? `${selectedTemplate.nameBn} — নির্দেশিকা ও ডেমো`
                  : `${selectedTemplate.nameEn} — Instructions & Demo`}
              </h2>
              <p className="text-xs text-slate-500">
                {bn ? selectedTemplate.nameEn : selectedTemplate.nameBn} • Approved by{' '}
                {selectedTemplate.clinicalApprovedBy}
              </p>
            </div>

            <button
              onClick={() => {
                setDemoReplayKey((k) => k + 1);
                speakVoiceCue(
                  (bn ? selectedTemplate.stepsBn : selectedTemplate.stepsEn).join(' '),
                  language,
                  false
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer hover:bg-teal-100 font-bangla"
            >
              <Volume2 className="w-4 h-4" />{' '}
              {bn ? 'পুনরায় দেখুন ও শুনুন' : 'Replay & Listen'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <ExerciseDemoSvg
                key={demoReplayKey}
                exerciseId={selectedTemplate.id}
                startAngle={selectedPlanItem.customStartAngle}
                targetAngle={selectedPlanItem.customTargetAngle}
              />
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-950 font-bangla">
                <strong>{bn ? 'ক্যামেরা পজিশনিং:' : 'Camera Positioning:'}</strong>{' '}
                {bn ? selectedTemplate.cameraGuideBn : selectedTemplate.cameraGuideEn}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 font-bangla mb-2">
                  {bn ? 'কীভাবে করবেন (ধাপসমূহ):' : 'How to Perform (Steps):'}
                </h3>
                <ol className="space-y-2">
                  {(bn ? selectedTemplate.stepsBn : selectedTemplate.stepsEn).map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-700 font-bangla bg-slate-50 p-3 rounded-xl"
                    >
                      <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                <h4 className="font-bold text-amber-950 text-sm font-bangla flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />{' '}
                  {bn ? 'সতর্কতা (Precautions)' : 'Safety Precautions'}
                </h4>
                {(bn ? selectedTemplate.precautionsBn : selectedTemplate.precautionsEn).map(
                  (p, i) => (
                    <p key={i} className="text-xs text-amber-900 font-bangla">
                      • {p}
                    </p>
                  )
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setSelectedExerciseId(null)}
                  className="py-4 px-5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer transition font-bangla"
                >
                  ← {bn ? 'ফিরে যান' : 'Back'}
                </button>
                <button
                  onClick={() => setInLiveSession(true)}
                  className="flex-1 py-4 px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-base shadow-md flex items-center justify-center gap-2 cursor-pointer transition font-bangla"
                >
                  <span>
                    {bn ? 'ক্যামেরা সেটআপ ও সেশন শুরু করুন' : 'Setup Camera & Start Session'}
                  </span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Session History & Adherence */}
      {tab === 'history' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold font-bangla">
                {bn ? 'সেশন সম্পন্ন' : 'Completed'}
              </p>
              <p className="text-2xl font-extrabold text-teal-700 mt-1">{completedCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold font-bangla">
                {bn ? 'মোট রেপস (Reps)' : 'Total Reps'}
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalReps}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold font-bangla">
                {bn ? 'সাপ্তাহিক লক্ষ্য' : 'Weekly Target'}
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 font-bangla">
                {activePatient.scheduledSessionsPerWeek} {bn ? 'দিন' : 'days'}
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold font-bangla">
                {bn ? 'নিরাপত্তা অবস্থা' : 'Safety Status'}
              </p>
              <p
                className={`text-sm font-bold mt-2 font-bangla ${
                  activePatient.safetyHoldActive ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {activePatient.safetyHoldActive
                  ? bn
                    ? 'রিভিউ অপেক্ষমাণ'
                    : 'Review Hold'
                  : bn
                  ? 'স্বাভাবিক'
                  : 'Clear'}
              </p>
            </div>
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-sky-950 font-bangla">
            <span>
              <strong>{bn ? 'গুরুত্বপূর্ণ তথ্য:' : 'Note:'}</strong>{' '}
              {bn
                ? 'এখানে আপনার ব্যায়ামে অংশগ্রহণের পরিসংখ্যান দেখানো হয়েছে। এটি সরাসরি ক্লিনিক্যাল সুস্থতার প্রমাণ নয়—চূড়ান্ত মূল্যায়ন আপনার ফিজিওথেরাপিস্ট করবেন।'
                : 'These numbers track exercise participation, not clinical recovery. Your physiotherapist evaluates clinical progress.'}
            </span>
            <button
              onClick={async () => {
                const summary = [
                  `PhysioBondhu Progress Update`,
                  `Patient: ${activePatient.name} (${activePatient.id})`,
                  `Therapist: ${activePatient.assignedTherapistName}`,
                  `Completed Sessions: ${completedCount} | Total Reps: ${totalReps}`,
                  `Safety Hold: ${activePatient.safetyHoldActive ? 'YES (Needs review)' : 'No'}`,
                  `Recent: ${patientSessions
                    .slice(0, 3)
                    .map(
                      (s) =>
                        `${s.exerciseNameEn} (${s.completedReps}/${s.prescribedReps} reps - ${s.status})`
                    )
                    .join('; ')}`,
                ].join('\n');
                try {
                  await navigator.clipboard.writeText(summary);
                  setCopiedSummary(true);
                  setTimeout(() => setCopiedSummary(false), 2500);
                } catch {
                  // ignore clipboard failure
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer shrink-0 font-bangla"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5" />{' '}
                  {bn ? 'কপি হয়েছে (WhatsApp-এ পেস্ট করুন)' : 'Copied for WhatsApp/SMS'}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />{' '}
                  {bn ? 'থেরাপিস্টকে পাঠাতে সামারি কপি করুন' : 'Copy Summary for Therapist'}
                </>
              )}
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900 font-bangla">
              {bn
                ? `সাম্প্রতিক সেশনসমূহ (${patientSessions.length})`
                : `Recent Sessions (${patientSessions.length})`}
            </div>
            {patientSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 font-bangla">
                {bn ? 'কোনো সেশন রেকর্ড পাওয়া যায়নি।' : 'No session records found.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {patientSessions.map((ses) => (
                  <div
                    key={ses.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-bold text-slate-900 font-bangla">
                        {bn ? ses.exerciseNameBn : ses.exerciseNameEn}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(ses.date).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {ses.durationSec}s
                        </span>
                        <span>
                          Reps: <strong>{ses.completedReps}/{ses.prescribedReps}</strong>
                        </span>
                        {ses.avgConfidence > 0 && (
                          <span>Confidence: {ses.avgConfidence}%</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 font-bangla">
                      {ses.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                          {bn ? 'সম্পন্ন' : 'Completed'}
                        </span>
                      )}
                      {ses.status === 'partial' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800">
                          {bn ? 'আংশিক' : 'Partial'}
                        </span>
                      )}
                      {ses.status === 'missed' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          {bn ? 'মিস হয়েছে' : 'Missed'}
                        </span>
                      )}
                      {ses.status === 'stopped_safety' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700">
                          {bn ? 'ব্যথার কারণে বন্ধ' : 'Safety Stop'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Privacy & Informed Consent */}
      {tab === 'privacy' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-7 h-7 text-teal-700 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-bangla">
                {bn ? 'গোপনীয়তা, ক্যামেরা নিরাপত্তা ও সম্মতি' : 'Privacy, Camera Safety & Consent'}
              </h2>
              <p className="text-xs text-slate-500">
                On-Device First Architecture • No Raw Video Storage
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700 font-bangla bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <li className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>
                {bn
                  ? 'আপনার ফোনের ক্যামেরা শুধুমাত্র আপনার ফোনের ভেতরেই শরীরের জয়েন্টের কোণ বিশ্লেষণ করে—কোনো ভিডিও সার্ভারে আপলোড বা সংরক্ষণ করা হয় না।'
                  : 'Your smartphone camera processes body landmarks locally on-device—raw video is never uploaded or stored.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>
                {bn
                  ? `শুধুমাত্র ব্যায়ামের রেপ সংখ্যা, সময়, কনফিডেন্স এবং ব্যথা রিপোর্ট আপনার নির্ধারিত ফিজিওথেরাপিস্ট (${activePatient.assignedTherapistName}) দেখতে পাবেন।`
                  : `Only rep counts, duration, confidence status, and discomfort reports are shared with your assigned physiotherapist (${activePatient.assignedTherapistName}).`}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>
                {bn
                  ? 'আপনার আলাদা অনুমতি ছাড়া কোনো তথ্য এআই মডেল প্রশিক্ষণের জন্য ব্যবহার করা হয় না।'
                  : 'Patient data is never used for AI model training without separate explicit permission.'}
              </span>
            </li>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="font-bold text-slate-900 text-sm font-bangla">
                {bn ? 'তথ্য সংরক্ষণে সম্মতি (Informed Consent)' : 'Informed Consent for Activity Storage'}
              </p>
              <p className="text-xs text-slate-500">
                Consent recorded on {activePatient.consentDate}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={activePatient.consentGiven}
                onChange={(e) => updatePatientConsent(activePatient.id, e.target.checked)}
                className="w-5 h-5 accent-teal-700"
              />
              <span className="text-sm font-bold text-slate-800 font-bangla">
                {activePatient.consentGiven
                  ? bn
                    ? 'সম্মত (Active)'
                    : 'Active'
                  : bn
                  ? 'স্থগিত'
                  : 'Paused'}
              </span>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-red-700 font-bangla">
                {bn ? 'ডেটা মুছে ফেলার অধিকার' : 'Right to Delete Data'}
              </p>
              <p className="text-xs text-slate-500">
                Remove all recorded session & technical logs for {activePatient.id}.
              </p>
            </div>

            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer font-bangla"
              >
                <Trash2 className="w-4 h-4" />{' '}
                {bn ? 'আমার সেশন ডেটা মুছুন' : 'Delete My Session Data'}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    deletePatientSessionData(activePatient.id);
                    setConfirmDelete(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer font-bangla"
                >
                  {bn ? 'নিশ্চিত করুন' : 'Confirm Delete'}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer font-bangla"
                >
                  {bn ? 'বাতিল' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <PatientChatbot />
    </div>
  );
};
