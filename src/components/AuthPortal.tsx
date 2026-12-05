import React, { useState } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  Languages,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';

export const AuthPortal: React.FC = () => {
  const {
    patients,
    activePatientId,
    setActivePatientId,
    setRole,
    therapist,
    language,
    setLanguage,
  } = usePhysio();
  const [patientIdInput, setPatientIdInput] = useState(activePatientId);
  const [loginError, setLoginError] = useState('');

  const bn = language === 'bn';

  const handlePatientLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const match = patients.find(
      (p) => p.id.toLowerCase() === patientIdInput.trim().toLowerCase()
    );
    if (!match) {
      setLoginError(
        bn
          ? 'রোগীর আইডি পাওয়া যায়নি (উদাহরণ: PB-1042, PB-1087, PB-1103)'
          : 'Patient ID not found (try PB-1042, PB-1087, PB-1103)'
      );
      return;
    }
    setLoginError('');
    setActivePatientId(match.id);
    setRole('patient');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 text-white flex flex-col justify-center px-4 py-10">
      <div className="max-w-5xl w-full mx-auto space-y-8">
        {/* Top Language Switcher */}
        <div className="flex justify-end">
          <div className="inline-flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setLanguage('bn')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-bangla cursor-pointer transition ${
                bn ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Languages className="w-3.5 h-3.5" /> বাংলা
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                !bn ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            {bn
              ? 'বাংলা-প্রথম • কনফিডেন্স-সচেতন এআই • থেরাপিস্ট-নিয়ন্ত্রিত'
              : 'Bangla-First • Confidence-Aware AI • Therapist-Controlled'}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            PhysioBondhu <span className="font-bangla text-teal-400">ফিজিওবন্ধু</span>
          </h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base font-bangla">
            {bn
              ? 'ঘরে বসে আপনার ফিজিওথেরাপিস্ট অনুমোদিত ব্যায়াম সঠিকভাবে করার এআই সহায়ক — বাংলা ভয়েস নির্দেশনা, স্মার্ট ক্যামেরা যাচাই এবং থেরাপিস্ট ড্যাশবোর্ডসহ।'
              : 'AI-assisted home rehabilitation following your physiotherapist-approved plan—with voice guidance, smart camera verification, and clinical oversight.'}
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
                <WifiOff className="w-3.5 h-3.5" /> {bn ? 'অফলাইন প্রস্তুত' : 'Offline-Ready Audio'}
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold font-bangla text-slate-900">
                {bn ? 'রোগী ও কেয়ারগিভার প্যানেল' : 'Patient & Caregiver Panel'}
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {bn ? 'Patient & Caregiver Home Rehabilitation App' : 'Home Rehabilitation Application'}
              </p>
            </div>

            <form onSubmit={handlePatientLogin} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1.5 font-bangla">
                  {bn
                    ? 'রোগী নির্বাচন করুন অথবা আইডি দিন (Patient ID)'
                    : 'Select Patient or Enter Patient ID'}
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
                      {bn ? p.nameBn : p.name} ({p.id})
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
                <span className="font-bangla">
                  {bn ? 'রোগী প্যানেলে প্রবেশ করুন' : 'Enter Patient Panel'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 font-bangla flex items-start gap-2">
              <HeartHandshake className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                {bn
                  ? 'বড় বাটন, বাংলা ভয়েস গাইডেন্স, অন-ডিভাইস ক্যামেরা (ভিডিও সেভ হয় না) এবং তাৎক্ষণিক ব্যথা স্টপ বাটন।'
                  : 'Large touch targets, voice guidance, on-device camera processing (no raw video saved), and instant safety stop.'}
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
                <h2 className="text-2xl font-extrabold text-white font-bangla">
                  {bn ? 'ফিজিওথেরাপিস্ট ড্যাশবোর্ড' : 'Physiotherapist Dashboard'}
                </h2>
                <p className="text-xs font-semibold text-slate-400 mt-0.5">
                  {bn
                    ? 'ক্লিনিক্যাল পরিকল্পনা, নিরাপত্তা পর্যালোচনা ও ফলো-আপ ব্যবস্থাপনা'
                    : 'Clinical Plan Governance, Safety Review & Follow-up Prioritization'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5 text-xs">
                <p className="font-bold text-white text-sm">{therapist.name}</p>
                <p className="text-slate-300">{therapist.credentials}</p>
                <p className="text-teal-400">{therapist.clinicName}</p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 font-bangla">
                <li>
                  •{' '}
                  {bn
                    ? 'নতুন রোগী নিবন্ধন ও হাঁটুর পুনর্বাসন পরিকল্পনা নির্ধারণ'
                    : 'Register patients & customize knee rehabilitation plans'}
                </li>
                <li>
                  •{' '}
                  {bn
                    ? 'মুভমেন্ট টেমপ্লেট, জয়েন্ট অ্যাঙ্গেল ও কনফিডেন্স থ্রেশহোল্ড অনুমোদন'
                    : 'Approve movement templates, joint angles & confidence thresholds'}
                </li>
                <li>
                  •{' '}
                  {bn
                    ? 'রোগীর ব্যথা রিপোর্ট, ক্যামেরা সতর্কতা ও প্রিন্টেবল QR কার্ড তৈরি'
                    : 'Review discomfort safety stops, camera alerts & printable QR cards'}
                </li>
              </ul>
            </div>

            <button
              onClick={() => setRole('therapist')}
              className="w-full py-3.5 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
            >
              <span className="font-bangla">
                {bn ? 'থেরাপিস্ট ড্যাশবোর্ডে প্রবেশ করুন' : 'Open Therapist Dashboard'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 font-bangla">
          {bn
            ? 'নিরাপত্তা বিজ্ঞপ্তি: ফিজিওবন্ধু ফিজিওথেরাপিস্ট-নির্ধারিত হোম ব্যায়ামে সহায়তা করে; এটি কখনোই চিকিৎসকের বিকল্প নয়।'
            : 'Safety Notice: PhysioBondhu supports physiotherapist-prescribed home exercise adherence and never replaces clinical judgment.'}
        </p>
      </div>
    </div>
  );
};
