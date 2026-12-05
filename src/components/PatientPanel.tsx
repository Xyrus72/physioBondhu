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
  Play,
  ShieldCheck,
  Trash2,
  UserCheck,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import { ExerciseTemplate } from '../types/physio';
import { speakBanglaCue } from '../utils/voiceEngine';
import { ExerciseDemoSvg } from './ExerciseDemoSvg';
import { LivePoseSession } from './LivePoseSession';
import { PatientChatbot } from './PatientChatbot';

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
    showEnglishSubtitles,
    setShowEnglishSubtitles,
    updatePatientConsent,
    deletePatientSessionData,
    deepLinkExerciseId,
    setDeepLinkExerciseId,
  } = usePhysio();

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
                  স্বাগতম, {activePatient.nameBn}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 text-slate-700">
                  {activePatient.id}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <WifiOff className="w-3 h-3" /> অফলাইন প্রস্তুত
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-bangla">
                তত্ত্বাবধায়ক থেরাপিস্ট: <strong className="text-slate-700">{activePatient.assignedTherapistName}</strong> • {activePatient.clinicName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch demo patient quickly */}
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
                  {p.name} ({p.id}) {p.safetyHoldActive ? '⚠ Hold' : ''}
                </option>
              ))}
            </select>

            <button
              onClick={() => setCaregiverMode(!caregiverMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
                caregiverMode
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              সহায়ক মোড
            </button>

            <button
              onClick={() => setShowEnglishSubtitles(!showEnglishSubtitles)}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {showEnglishSubtitles ? 'বাংলা + EN' : 'শুধু বাংলা'}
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
                  কেয়ারগিভার প্রস্তুতি চেকলিস্ট ({activePatient.caregiverName || 'পরিবারের সদস্য'})
                </span>
              </div>
              <button
                onClick={() =>
                  speakBanglaCue(
                    'রোগীকে আরামদায়ক চেয়ার বা বিছানায় বসান। ফোনটি চার থেকে পাঁচ ফুট দূরে পাশ থেকে রাখুন এবং ঘরে পর্যাপ্ত আলো নিশ্চিত করুন।',
                    false
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> শুনুন
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bangla">
              {[
                { key: 'chair' as const, label: 'চেয়ার / বিছানা স্থির আছে' },
                { key: 'distance' as const, label: 'ফোন ৪–৫ ফুট দূরে রাখা' },
                { key: 'lighting' as const, label: 'ঘরে পর্যাপ্ত আলো আছে' },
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
                  <span>{item.label}</span>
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
                থেরাপিস্টের পর্যালোচনা প্রয়োজন — ব্যায়াম সাময়িকভাবে স্থগিত
              </h3>
              <p className="text-xs text-red-800 mt-1">
                {activePatient.safetyHoldReason ||
                  'Pain/discomfort was reported. Your physiotherapist must review before resuming exercises.'}
              </p>
            </div>
          </div>
        )}
      </header>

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
          <span className="font-bangla">আমার ব্যায়াম</span>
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
          <span className="font-bangla">ইতিহাস ও অগ্রগতি</span>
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
          <span className="font-bangla">নিরাপত্তা ও সম্মতি</span>
        </button>
      </div>

      {/* Tab 1: Exercises List OR Demonstration View */}
      {tab === 'exercises' && !selectedTemplate && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-bangla">
                থেরাপিস্ট অনুমোদিত হাঁটুর পুনর্বাসন পরিকল্পনা
              </h2>
              {showEnglishSubtitles && (
                <p className="text-xs text-slate-500">
                  Condition: {activePatient.conditionEn} • {enabledPlanItems.length} assigned exercises
                </p>
              )}
            </div>
            <button
              onClick={() =>
                speakBanglaCue(
                  `স্বাগতম ${activePatient.nameBn}। আপনার আজকের নির্ধারিত ব্যায়াম বেছে নিন।`,
                  false
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer hover:bg-teal-100"
            >
              <Volume2 className="w-4 h-4" /> নির্দেশনা শুনুন
            </button>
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
                      <span className="text-xs text-slate-500 font-semibold">
                        {item.sessionsPerWeek} দিন/সপ্তাহ
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900 font-bangla">
                        {tpl.nameBn}
                      </h3>
                      {showEnglishSubtitles && (
                        <p className="text-xs font-semibold text-slate-500">{tpl.nameEn}</p>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 font-bangla leading-relaxed">
                      {tpl.descriptionBn}
                    </p>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 font-bangla">
                      <strong className="text-teal-800">থেরাপিস্টের নোট:</strong>{' '}
                      {item.therapistNotesBn}
                    </div>
                  </div>

                  <button
                    disabled={activePatient.safetyHoldActive}
                    onClick={() => setSelectedExerciseId(tpl.id)}
                    className={`mt-5 w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                      activePatient.safetyHoldActive
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-teal-700 hover:bg-teal-800 text-white shadow-sm cursor-pointer'
                    }`}
                  >
                    {activePatient.safetyHoldActive ? (
                      <>
                        <Lock className="w-4 h-4" /> থেরাপিস্ট রিভিউ বাকি
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> ডেমো দেখুন ও শুরু করুন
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
                className="text-xs font-bold text-teal-700 hover:underline mb-1 cursor-pointer"
              >
                ← ব্যায়াম তালিকায় ফিরুন
              </button>
              <h2 className="text-2xl font-bold text-slate-900 font-bangla">
                {selectedTemplate.nameBn} — নির্দেশিকা ও ডেমো
              </h2>
              {showEnglishSubtitles && (
                <p className="text-sm text-slate-500">
                  {selectedTemplate.nameEn} • Approved by {selectedTemplate.clinicalApprovedBy}
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setDemoReplayKey((k) => k + 1);
                speakBanglaCue(selectedTemplate.stepsBn.join(' '), false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer hover:bg-teal-100"
            >
              <Volume2 className="w-4 h-4" /> পুনরায় দেখুন ও শুনুন (Replay Demo)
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
                <strong>ক্যামেরা পজিশনিং:</strong> {selectedTemplate.cameraGuideBn}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 font-bangla mb-2">
                  কীভাবে করবেন (ধাপসমূহ):
                </h3>
                <ol className="space-y-2">
                  {selectedTemplate.stepsBn.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-700 font-bangla bg-slate-50 p-3 rounded-xl"
                    >
                      <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>
                        {step}
                        {showEnglishSubtitles && (
                          <span className="block text-xs text-slate-500 mt-0.5 font-sans">
                            {selectedTemplate.stepsEn[idx]}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                <h4 className="font-bold text-amber-950 text-sm font-bangla flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> সতর্কতা (Precautions)
                </h4>
                {selectedTemplate.precautionsBn.map((p, i) => (
                  <p key={i} className="text-xs text-amber-900 font-bangla">
                    • {p}
                  </p>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setSelectedExerciseId(null)}
                  className="py-4 px-5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer transition"
                >
                  ← ফিরে যান
                </button>
                <button
                  onClick={() => setInLiveSession(true)}
                  className="flex-1 py-4 px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-base shadow-md flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <span>ক্যামেরা সেটআপ ও সেশন শুরু করুন</span>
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
              <p className="text-xs text-slate-500 font-semibold">সেশন সম্পন্ন</p>
              <p className="text-2xl font-extrabold text-teal-700 mt-1">{completedCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold">মোট রেপস (Reps)</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalReps}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold">সাপ্তাহিক লক্ষ্য</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {activePatient.scheduledSessionsPerWeek} দিন
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500 font-semibold">নিরাপত্তা অবস্থা</p>
              <p
                className={`text-sm font-bold mt-2 ${
                  activePatient.safetyHoldActive ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {activePatient.safetyHoldActive ? 'রিভিউ অপেক্ষমাণ' : 'স্বাভাবিক'}
              </p>
            </div>
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-sky-950 font-bangla">
            <span>
              <strong>গুরুত্বপূর্ণ তথ্য:</strong> এখানে আপনার ব্যায়ামে অংশগ্রহণের পরিসংখ্যান দেখানো হয়েছে। এটি সরাসরি ক্লিনিক্যাল সুস্থতার প্রমাণ নয়—চূড়ান্ত মূল্যায়ন আপনার ফিজিওথেরাপিস্ট করবেন।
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer shrink-0"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5" /> কপি হয়েছে (WhatsApp-এ পেস্ট করুন)
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> থেরাপিস্টকে পাঠাতে সামারি কপি করুন
                </>
              )}
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 font-bold text-slate-900 font-bangla">
              সাম্প্রতিক সেশনসমূহ ({patientSessions.length})
            </div>
            {patientSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 font-bangla">
                কোনো সেশন রেকর্ড পাওয়া যায়নি।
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
                        {ses.exerciseNameBn}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({ses.exerciseNameEn})
                        </span>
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

                    <div className="flex items-center gap-2">
                      {ses.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> সম্পন্ন
                        </span>
                      )}
                      {ses.status === 'partial' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800">
                          আংশিক
                        </span>
                      )}
                      {ses.status === 'missed' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          মিস হয়েছে
                        </span>
                      )}
                      {ses.status === 'stopped_safety' && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700">
                          ব্যথার কারণে বন্ধ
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
                গোপনীয়তা, ক্যামেরা নিরাপত্তা ও সম্মতি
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
                আপনার ফোনের ক্যামেরা শুধুমাত্র আপনার ফোনের ভেতরেই শরীরের জয়েন্টের কোণ বিশ্লেষণ করে—কোনো ভিডিও সার্ভারে আপলোড বা সংরক্ষণ করা হয় না।
              </span>
            </li>
            <li className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>
                শুধুমাত্র ব্যায়ামের রেপ সংখ্যা, সময়, কনফিডেন্স এবং ব্যথা রিপোর্ট আপনার নির্ধারিত ফিজিওথেরাপিস্ট ({activePatient.assignedTherapistName}) দেখতে পাবেন।
              </span>
            </li>
            <li className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>
                আপনার আলাদা অনুমতি ছাড়া কোনো তথ্য এআই মডেল প্রশিক্ষণের জন্য ব্যবহার করা হয় না।
              </span>
            </li>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="font-bold text-slate-900 text-sm font-bangla">
                তথ্য সংরক্ষণে সম্মতি (Informed Consent)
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
              <span className="text-sm font-bold text-slate-800">
                {activePatient.consentGiven ? 'সম্মত (Active)' : 'স্থগিত'}
              </span>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-red-700 font-bangla">ডেটা মুছে ফেলার অধিকার</p>
              <p className="text-xs text-slate-500">
                Remove all recorded session & technical logs for {activePatient.id}.
              </p>
            </div>

            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> আমার সেশন ডেটা মুছুন
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    deletePatientSessionData(activePatient.id);
                    setConfirmDelete(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                >
                  নিশ্চিত করুন (Confirm Delete)
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  বাতিল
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
