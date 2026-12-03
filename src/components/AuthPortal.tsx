import React, { useState } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';

export const AuthPortal: React.FC = () => {
  const { patients, activePatientId, setActivePatientId, setRole, therapist } = usePhysio();
  const [patientIdInput, setPatientIdInput] = useState(activePatientId);
  const [loginError, setLoginError] = useState('');

  const handlePatientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const match = patients.find(
      (p) => p.id.toLowerCase() === patientIdInput.trim().toLowerCase()
    );
    if (!match) {
      setLoginError('রোগীর আইডি পাওয়া যায়নি (উদাহরণ: PB-1042, PB-1087, PB-1103)');
      return;
    }
    setLoginError('');
    setActivePatientId(match.id);
    setRole('patient');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 text-white flex flex-col justify-center px-4 py-10">
      <div className="max-w-5xl w-full mx-auto space-y-8">
        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            Bangla-First • Confidence-Aware AI • Therapist-Controlled
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            PhysioBondhu <span className="font-bangla text-teal-400">ফিজিওবন্ধু</span>
          </h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base font-bangla">
            ঘরে বসে আপনার ফিজিওথেরাপিস্ট অনুমোদিত ব্যায়াম সঠিকভাবে করার এআই সহায়ক — বাংলা ভয়েস নির্দেশনা, স্মার্ট ক্যামেরা যাচাই এবং থেরাপিস্ট ড্যাশবোর্ডসহ।
          </p>
        </div>

        {/* Two Distinct Panels Entry */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Patient & Caregiver Panel Card */}
          <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-7 shadow-xl space-y-5 border border-slate-200">
            <div className="flex items-start justify-between">
              <div className="p-3 rounded-2xl bg-teal-50 text-teal-700">
                <UserCheck className="w-7 h-7" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <WifiOff className="w-3.5 h-3.5" /> Offline-Ready Audio
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold font-bangla text-slate-900">
                রোগী ও কেয়ারগিভার প্যানেল
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Patient & Caregiver Home Rehabilitation App
              </p>
            </div>

            <form onSubmit={handlePatientLogin} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5 font-bangla">
                  রোগী নির্বাচন করুন অথবা আইডি দিন (Patient ID)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {patients.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        setPatientIdInput(p.id);
                        setLoginError('');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                        patientIdInput === p.id
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p.nameBn} ({p.id})
                    </button>
                  ))}
                </div>
                <input
                  value={patientIdInput}
                  onChange={(e) => setPatientIdInput(e.target.value)}
                  placeholder="e.g. PB-1042"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900"
                />
                {loginError && (
                  <p className="text-xs text-red-600 font-bangla mt-1">{loginError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
              >
                <span className="font-bangla">রোগী প্যানেলে প্রবেশ করুন</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 font-bangla flex items-start gap-2">
              <HeartHandshake className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                বড় বাটন, বাংলা ভয়েস গাইডেন্স, অন-ডিভাইস ক্যামেরা (ভিডিও সেভ হয় না) এবং তাৎক্ষণিক ব্যথা স্টপ বাটন।
              </span>
            </div>
          </div>

          {/* Physiotherapist Panel Card */}
          <div className="bg-slate-900/90 text-white rounded-3xl p-6 sm:p-7 shadow-xl space-y-5 border border-slate-700 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-start justify-between">
                <div className="p-3 rounded-2xl bg-teal-500/20 text-teal-300">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <span className="text-xs font-mono font-bold text-teal-300 bg-teal-500/15 px-3 py-1 rounded-full border border-teal-500/30">
                  {therapist.bpaRegNo}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-white">
                  Physiotherapist Dashboard
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-0.5">
                  Clinical Plan Governance, Safety Review & Follow-up Prioritization
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5 text-xs">
                <p className="font-bold text-white text-sm">{therapist.name}</p>
                <p className="text-slate-300">{therapist.credentials}</p>
                <p className="text-teal-400">{therapist.clinicName}</p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300">
                <li>• Register patients & customize knee rehabilitation plans</li>
                <li>• Approve movement templates, joint angles & confidence thresholds</li>
                <li>• Review discomfort safety stops, camera alerts & follow-up queue</li>
              </ul>
            </div>

            <button
              onClick={() => setRole('therapist')}
              className="w-full py-3.5 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
            >
              <span>Open Therapist Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Safety Notice: PhysioBondhu supports physiotherapist-prescribed home exercise adherence and never replaces clinical judgment or diagnoses injuries.
        </p>
      </div>
    </div>
  );
};
