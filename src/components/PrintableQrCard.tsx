import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Check,
  Copy,
  Printer,
  QrCode,
  ScanLine,
  ShieldAlert,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import { ExerciseTemplate } from '../types/physio';

interface Props {
  defaultPatientId?: string;
}

export const PrintableQrCard: React.FC<Props> = ({ defaultPatientId }) => {
  const { patients, templates, therapist, openFromQrLink, language } = usePhysio();
  const bn = language === 'bn';

  const [patientId, setPatientId] = useState(defaultPatientId || patients[0]?.id || 'PB-1042');
  const [selectedExId, setSelectedExId] = useState<'all' | ExerciseTemplate['id']>('all');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const patient = patients.find((p) => p.id === patientId) ?? patients[0];
  const enabledPlan = patient.plan.filter((item) => item.enabled);

  const displayedExercises = useMemo(() => {
    if (selectedExId === 'all') return enabledPlan;
    return enabledPlan.filter((item) => item.templateId === selectedExId);
  }, [enabledPlan, selectedExId]);

  const qrUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://physiobondhu.app';
    const params = new URLSearchParams({ pid: patient.id });
    if (selectedExId !== 'all') {
      params.set('ex', selectedExId);
    }
    return `${origin}/#/patient?${params.toString()}`;
  }, [patient.id, selectedExId]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Controls (Hidden when printing) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2 font-bangla">
              <QrCode className="w-6 h-6 text-teal-700" />
              {bn ? 'প্রিন্টেবল QR ব্যায়াম কার্ড' : 'Printable QR Exercise Card'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-bangla">
              {bn
                ? 'রোগী বা কেয়ারগিভারের জন্য ক্লিনিক হ্যান্ডআউট কার্ড প্রিন্ট করুন—QR স্ক্যান করলেই নির্ধারিত ব্যায়াম চালু হবে।'
                : 'Print a clinic handout card for the patient or caregiver—scanning the QR code launches their exact assigned plan.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                openFromQrLink(
                  patient.id,
                  selectedExId === 'all' ? undefined : selectedExId
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer"
            >
              <ScanLine className="w-4 h-4" /> Test Scan QR
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-sm cursor-pointer font-bangla"
            >
              <Printer className="w-4 h-4" /> {bn ? 'কার্ড প্রিন্ট করুন' : 'Print Card'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 shadow-xs">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              Select Patient
            </label>
            <select
              value={patient.id}
              onChange={(e) => {
                setPatientId(e.target.value);
                setSelectedExId('all');
              }}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold bg-slate-50 cursor-pointer"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              Card Scope
            </label>
            <select
              value={selectedExId}
              onChange={(e) =>
                setSelectedExId(e.target.value as 'all' | ExerciseTemplate['id'])
              }
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold bg-slate-50 cursor-pointer"
            >
              <option value="all">Full Assigned Plan ({enabledPlan.length} exercises)</option>
              {enabledPlan.map((item) => {
                const tpl = templates.find((t) => t.id === item.templateId);
                return (
                  <option key={item.templateId} value={item.templateId}>
                    Single Exercise: {tpl?.nameEn}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              Encoded QR Deep-Link
            </label>
            <div className="flex items-center gap-1.5">
              <input
                readOnly
                value={qrUrl}
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono bg-slate-50 text-slate-600 truncate"
              />
              <button
                onClick={handleCopyUrl}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                title="Copy QR Link"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Handout Sheet */}
      <div className="bg-white rounded-3xl border-2 border-slate-300 p-6 sm:p-8 shadow-md print:shadow-none print:border-slate-800 print:rounded-none max-w-4xl mx-auto space-y-6">
        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-5 pb-5 border-b-2 border-slate-200">
          <div className="space-y-1.5 flex-1 min-w-[240px]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center font-extrabold text-sm">
                PB
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  PhysioBondhu <span className="font-bangla text-teal-700">ফিজিওবন্ধু</span>
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {therapist.clinicName}
                </p>
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <p>
                <span className="text-slate-500">Patient:</span>{' '}
                <strong className="text-slate-900">
                  {patient.name} ({patient.nameBn})
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Patient ID:</span>{' '}
                <strong className="font-mono text-teal-800">{patient.id}</strong>
              </p>
              <p>
                <span className="text-slate-500">Condition:</span>{' '}
                <strong className="text-slate-800">{patient.conditionEn}</strong>
              </p>
              <p>
                <span className="text-slate-500">Caregiver:</span>{' '}
                <strong className="text-slate-800">{patient.caregiverName || 'Self'}</strong>
              </p>
              <p className="col-span-2">
                <span className="text-slate-500">Prescribed By:</span>{' '}
                <strong className="text-slate-900">{therapist.name}</strong> ({therapist.bpaRegNo})
              </p>
            </div>
          </div>

          {/* Real Scannable QR Box */}
          <div className="flex flex-col items-center p-3.5 rounded-2xl border-2 border-teal-700 bg-teal-50/40 shrink-0">
            <QRCodeSVG value={qrUrl} size={126} level="M" bgColor="#ffffff" fgColor="#0f172a" />
            <p className="text-[11px] font-bold text-teal-900 font-bangla mt-2 text-center">
              ফোনে স্ক্যান করে শুরু করুন
            </p>
            <p className="text-[10px] text-slate-500 font-mono">Scan to open plan</p>
          </div>
        </div>

        {/* Safety Hold Notice if active */}
        {patient.safetyHoldActive && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 flex items-start gap-2.5 text-xs text-red-900">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <strong>Clinical Hold Notice:</strong> {patient.safetyHoldReason}
            </div>
          </div>
        )}

        {/* Assigned Exercises Breakdown */}
        <div className="space-y-4">
          <h4 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
            অনুমোদিত ব্যায়ামের নির্দেশিকা (Approved Rehabilitation Exercises)
          </h4>

          {displayedExercises.length === 0 ? (
            <p className="text-sm text-slate-500">No active exercises assigned for this patient.</p>
          ) : (
            <div className="space-y-4">
              {displayedExercises.map((item, idx) => {
                const tpl = templates.find((t) => t.id === item.templateId);
                if (!tpl) return null;
                return (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="font-bold text-slate-900 text-base font-bangla">
                        {idx + 1}. {tpl.nameBn}{' '}
                        <span className="font-sans text-xs font-semibold text-slate-500">
                          ({tpl.nameEn})
                        </span>
                      </h5>
                      <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900">
                          {item.prescribedReps} Reps × {item.prescribedSets} Sets
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800">
                          {item.sessionsPerWeek} days/wk
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                          Target {item.customTargetAngle}°
                        </span>
                      </div>
                    </div>

                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 font-bangla">
                      {tpl.stepsBn.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200 font-bangla text-slate-700">
                        <strong className="text-teal-800">ক্যামেরা সেটআপ:</strong> {tpl.cameraGuideBn}
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 font-bangla text-amber-950">
                        <strong className="inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> সতর্কতা:
                        </strong>{' '}
                        {item.therapistNotesBn}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Safety Instructions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600 font-bangla">
          <p>
            <strong>জরুরি নিরাপত্তা নিয়ম:</strong> ব্যায়ামের সময় তীব্র ব্যথা বা অস্বস্তি হলে সাথে সাথে থামুন এবং অ্যাপের লাল &ldquo;থামান&rdquo; বাটনে চাপ দিন।
          </p>
          <p className="font-mono text-slate-400">
            Generated {new Date().toISOString().slice(0, 10)} • On-device AI
          </p>
        </div>
      </div>
    </div>
  );
};
