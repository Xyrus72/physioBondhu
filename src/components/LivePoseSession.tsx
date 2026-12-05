import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  Lightbulb,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import {
  AssignedExercisePlanItem,
  ConfidenceBand,
  ExerciseTemplate,
  RepPhase,
  SafetyState,
} from '../types/physio';
import { playChime, speakVoiceCue, stopBanglaSpeech } from '../utils/voiceEngine';
import { computeExercisePose } from '../utils/poseGeometry';
import { VoiceWaveOrb } from './VoiceWaveOrb';

interface Props {
  template: ExerciseTemplate;
  planItem: AssignedExercisePlanItem;
  onExit: () => void;
  onBackToDemo?: () => void;
  onViewHistory?: () => void;
}

interface LandmarkPoint {
  x: number;
  y: number;
  visibility: number;
}

function calcAngleDeg(a: LandmarkPoint, b: LandmarkPoint, c: LandmarkPoint): number {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const dot = ab.x * cb.x + ab.y * cb.y;
  const magAB = Math.hypot(ab.x, ab.y);
  const magCB = Math.hypot(cb.x, cb.y);
  if (magAB === 0 || magCB === 0) return 90;
  const cos = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}

const STATE_BADGE: Record<
  SafetyState,
  { labelBn: string; labelEn: string; cls: string }
> = {
  READY: {
    labelBn: 'প্রস্তুত',
    labelEn: 'READY',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  CAMERA_CHECK: {
    labelBn: 'ক্যামেরা যাচাই',
    labelEn: 'CAMERA CHECK',
    cls: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  MONITORING: {
    labelBn: 'পর্যবেক্ষণ চলছে',
    labelEn: 'MONITORING',
    cls: 'bg-teal-50 text-teal-700 border-teal-300',
  },
  PAUSED: {
    labelBn: 'বিরতি',
    labelEn: 'PAUSED',
    cls: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  STOPPED_SAFETY: {
    labelBn: 'নিরাপত্তা বিরতি',
    labelEn: 'STOPPED / SAFETY EVENT',
    cls: 'bg-red-50 text-red-700 border-red-300',
  },
  SESSION_COMPLETE: {
    labelBn: 'সেশন সম্পন্ন',
    labelEn: 'SESSION COMPLETE',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  },
};

export const LivePoseSession: React.FC<Props> = ({
  template,
  planItem,
  onExit,
  onBackToDemo,
  onViewHistory,
}) => {
  const {
    activePatient,
    language,
    showEnglishSubtitles,
    caregiverMode,
    recordSession,
    logTechnicalEvent,
    submitSafetyReport,
  } = usePhysio();
  const bn = language === 'bn';

  const [safetyState, setSafetyState] = useState<SafetyState>('READY');
  const [inputMode, setInputMode] = useState<'simulator' | 'webcam'>('simulator');
  const [muted, setMuted] = useState(false);

  // Camera Check diagnostics
  const [simLightingOk, setSimLightingOk] = useState(true);
  const [simDistanceOk, setSimDistanceOk] = useState(true);
  const [simOrientationOk, setSimOrientationOk] = useState(true);
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [mediapipeReady, setMediapipeReady] = useState(false);

  // Simulator controls
  const [autoPlaySim, setAutoPlaySim] = useState(true);
  const [simConfidencePreset, setSimConfidencePreset] = useState<'high' | 'medium' | 'low'>('high');
  const [simAngle, setSimAngle] = useState(planItem.customStartAngle);

  // Real-time tracking state
  const [currentAngle, setCurrentAngle] = useState(planItem.customStartAngle);
  const [confidenceScore, setConfidenceScore] = useState(0.92);
  const [repPhase, setRepPhase] = useState<RepPhase>('INITIAL');
  const [completedReps, setCompletedReps] = useState(0);
  const [peakAngle, setPeakAngle] = useState(planItem.customStartAngle);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeCue, setActiveCue] = useState(template.approvedVoiceCues.start);
  const [techIssuesEncountered, setTechIssuesEncountered] = useState<string[]>([]);
  const [confidenceSamples, setConfidenceSamples] = useState<number[]>([]);

  // Safety / Discomfort modal state
  const [discomfortSeverity, setDiscomfortSeverity] = useState<'mild' | 'moderate' | 'severe'>('mild');
  const [discomfortNote, setDiscomfortNote] = useState('');
  const [consentToSave, setConsentToSave] = useState(true);
  const [safetySubmitted, setSafetySubmitted] = useState(false);

  // Post-session check-in
  const [sessionSaved, setSessionSaved] = useState(false);
  const [preSessionPain, setPreSessionPain] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const repPhaseRef = useRef<RepPhase>('INITIAL');
  const holdStartRef = useRef<number | null>(null);
  const lastCueTimeRef = useRef<number>(0);
  const lastTechLogRef = useRef<number>(0);

  const startAngle = planItem.customStartAngle;
  const targetAngle = planItem.customTargetAngle;
  const tolerance = template.movementParams.toleranceDeg;

  const confidenceBand: ConfidenceBand = useMemo(() => {
    if (confidenceScore >= template.movementParams.highConfidenceMin) return 'HIGH';
    if (confidenceScore >= template.movementParams.mediumConfidenceMin) return 'MEDIUM';
    return 'LOW';
  }, [confidenceScore, template.movementParams]);

  const cameraChecksPassed = useMemo(() => {
    if (inputMode === 'simulator') {
      return simLightingOk && simDistanceOk && simOrientationOk;
    }
    return webcamActive && confidenceScore >= template.movementParams.mediumConfidenceMin;
  }, [
    inputMode,
    simLightingOk,
    simDistanceOk,
    simOrientationOk,
    webcamActive,
    confidenceScore,
    template.movementParams.mediumConfidenceMin,
  ]);

  const triggerCue = useCallback(
    (cue: ExerciseTemplate['approvedVoiceCues'][keyof ExerciseTemplate['approvedVoiceCues']], force = false) => {
      const now = Date.now();
      if (!force && now - lastCueTimeRef.current < 2600) return;
      lastCueTimeRef.current = now;
      setActiveCue(cue);
      speakVoiceCue(language === 'bn' ? cue.bn : cue.en, language, muted);
    },
    [language, muted]
  );

  // Clean up camera & speech on unmount
  useEffect(() => {
    return () => {
      stopBanglaSpeech();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Session timer during MONITORING
  useEffect(() => {
    if (safetyState !== 'MONITORING') return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [safetyState]);

  // Webcam + optional MediaPipe Pose Landmarker loop
  useEffect(() => {
    if (inputMode !== 'webcam') {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setWebcamActive(false);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let landmarker: { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks?: LandmarkPoint[][] }; close?: () => void } | null = null;

    async function initWebcamAndPose() {
      setWebcamError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setWebcamActive(true);

        // Try loading MediaPipe PoseLandmarker from CDN
        try {
          const vision = await import('@mediapipe/tasks-vision');
          const filesetResolver = await vision.FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
          );
          landmarker = await vision.PoseLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
          if (!cancelled) setMediapipeReady(true);
        } catch {
          // If offline / CDN blocked, stay gracefully in webcam + manual/fallback overlay
          if (!cancelled) setMediapipeReady(false);
        }

        const renderFrame = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState >= 2) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 480;
              ctx.clearRect(0, 0, canvas.width, canvas.height);

              if (landmarker) {
                const result = landmarker.detectForVideo(video, performance.now());
                const pts = result.landmarks?.[0];
                if (pts && pts.length > 28) {
                  // MediaPipe indices: 12=R Shoulder, 14=R Elbow, 16=R Wrist, 24=R Hip, 26=R Knee, 28=R Ankle
                  const sh = pts[12];
                  const el = pts[14];
                  const wr = pts[16];
                  const hip = pts[24];
                  const knee = pts[26];
                  const ankle = pts[28];

                  const isUpper =
                    template.movementParams.trackedJoint === 'Shoulder' ||
                    template.movementParams.trackedJoint === 'Elbow';

                  const drawPts = isUpper ? [sh, el, wr, hip] : [sh, hip, knee, ankle];
                  const avgVis =
                    drawPts.reduce((acc, p) => acc + (p.visibility ?? 0.8), 0) / drawPts.length;

                  setConfidenceScore(Number(avgVis.toFixed(2)));
                  const computedAngle =
                    template.movementParams.trackedJoint === 'Knee'
                      ? calcAngleDeg(hip, knee, ankle)
                      : template.movementParams.trackedJoint === 'Elbow'
                      ? calcAngleDeg(sh, el, wr)
                      : template.movementParams.trackedJoint === 'Shoulder'
                      ? calcAngleDeg(hip, sh, el)
                      : calcAngleDeg(sh, hip, knee);
                  setCurrentAngle(computedAngle);
                  ctx.strokeStyle = avgVis >= 0.8 ? '#2dd4bf' : avgVis >= 0.5 ? '#f59e0b' : '#94a3b8';
                  ctx.lineWidth = 6;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  drawPts.forEach((p, idx) => {
                    const px = p.x * canvas.width;
                    const py = p.y * canvas.height;
                    if (idx === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                  });
                  ctx.stroke();

                  drawPts.forEach((p) => {
                    const px = p.x * canvas.width;
                    const py = p.y * canvas.height;
                    ctx.fillStyle = '#0f172a';
                    ctx.beginPath();
                    ctx.arc(px, py, 8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#5eead4';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                  });
                } else {
                  setConfidenceScore(0.32);
                }
              }
            }
          }
          rafId = requestAnimationFrame(renderFrame);
        };
        rafId = requestAnimationFrame(renderFrame);
      } catch {
        if (!cancelled) {
          setWebcamError(
            'ক্যামেরা চালু করা যায়নি অথবা অনুমতি দেওয়া হয়নি। আপনি নিচের "Interactive Simulator" মোডে সম্পূর্ণ এআই সেশন পরীক্ষা করতে পারেন।'
          );
          setWebcamActive(false);
        }
      }
    }

    void initWebcamAndPose();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (landmarker?.close) landmarker.close();
    };
  }, [inputMode, template.movementParams.trackedJoint]);

  // Interactive Pose Simulator loop
  useEffect(() => {
    if (inputMode !== 'simulator') return;

    const targetConf =
      simConfidencePreset === 'high' ? 0.92 : simConfidencePreset === 'medium' ? 0.65 : 0.34;
    setConfidenceScore(targetConf);

    if (safetyState !== 'MONITORING' || !autoPlaySim) {
      setCurrentAngle(simAngle);
      return;
    }

    let rafId = 0;
    const startMs = performance.now();

    const tick = (now: number) => {
      // Only advance movement cleanly when confidence is not LOW
      const elapsed = (now - startMs) / 1000;
      const cycle = elapsed % 3.6;
      let p = 0;
      if (cycle < 1.3) p = cycle / 1.3;
      else if (cycle < 2.3) p = 1;
      else p = 1 - (cycle - 2.3) / 1.3;

      const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
      const angle = Math.round(startAngle + (targetAngle - startAngle) * eased);
      setSimAngle(angle);
      setCurrentAngle(angle);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    inputMode,
    simConfidencePreset,
    safetyState,
    autoPlaySim,
    startAngle,
    targetAngle,
    simAngle,
  ]);

  // State-based Repetition Counter & Confidence-Aware AI Rules
  useEffect(() => {
    if (safetyState !== 'MONITORING') return;

    setConfidenceSamples((prev) => [...prev.slice(-40), Math.round(confidenceScore * 100)]);

    // Confidence-Aware AI gate
    if (confidenceBand === 'LOW') {
      // Pause analysis & give NO corrective coaching
      triggerCue(template.approvedVoiceCues.lowConfidence);
      const now = Date.now();
      if (now - lastTechLogRef.current > 8000) {
        lastTechLogRef.current = now;
        const msg = `Low detection confidence (${Math.round(confidenceScore * 100)}%) — analysis paused safely`;
        setTechIssuesEncountered((prev) =>
          prev.includes(msg) ? prev : [...prev, msg]
        );
        logTechnicalEvent({
          patientId: activePatient.id,
          patientName: activePatient.name,
          exerciseNameEn: template.nameEn,
          timestamp: new Date().toISOString(),
          issueType: 'low_confidence_pause',
          detail: msg,
          confidenceScore: Math.round(confidenceScore * 100),
        });
      }
      return;
    }

    if (confidenceBand === 'MEDIUM') {
      // Request camera adjustment, pause rep counting
      triggerCue(template.approvedVoiceCues.adjustCamera);
      return;
    }

    // HIGH confidence: run normalized state-based repetition state machine
    // Works for both increasing (90 -> 165) and decreasing (175 -> 95) angle exercises
    const span = targetAngle - startAngle;
    const absSpan = Math.abs(span) || 1;
    const progress01 = (currentAngle - startAngle) / span;
    const tolRatio = tolerance / absSpan;

    if (span >= 0) {
      setPeakAngle((prev) => Math.max(prev, currentAngle));
    } else {
      setPeakAngle((prev) => Math.min(prev, currentAngle));
    }

    const targetReached = progress01 >= 1 - tolRatio;
    const returnedStart = progress01 <= tolRatio;

    const phase = repPhaseRef.current;

    if (phase === 'INITIAL' && progress01 > 0.35) {
      repPhaseRef.current = 'MOVING_UP';
      setRepPhase('MOVING_UP');
    } else if (phase === 'MOVING_UP' && targetReached) {
      repPhaseRef.current = 'TARGET_HOLD';
      setRepPhase('TARGET_HOLD');
      holdStartRef.current = Date.now();
    } else if (phase === 'TARGET_HOLD') {
      if (progress01 < 1 - tolRatio * 1.5) {
        repPhaseRef.current = 'RETURNING';
        setRepPhase('RETURNING');
      }
    } else if (phase === 'RETURNING' && returnedStart) {
      repPhaseRef.current = 'INITIAL';
      setRepPhase('INITIAL');
      setCompletedReps((prev) => {
        const next = prev + 1;
        playChime(next >= planItem.prescribedReps ? 'complete' : 'rep', muted);
        if (next >= planItem.prescribedReps) {
          triggerCue(template.approvedVoiceCues.complete, true);
          setSafetyState('SESSION_COMPLETE');
        } else {
          triggerCue(template.approvedVoiceCues.goodRep, true);
        }
        return next;
      });
    }
  }, [
    safetyState,
    currentAngle,
    confidenceScore,
    confidenceBand,
    startAngle,
    targetAngle,
    tolerance,
    planItem.prescribedReps,
    muted,
    template,
    activePatient.id,
    activePatient.name,
    triggerCue,
    logTechnicalEvent,
  ]);

  const handleStartCameraCheck = () => {
    setSafetyState('CAMERA_CHECK');
    if (!cameraChecksPassed) {
      triggerCue(template.approvedVoiceCues.adjustCamera, true);
    }
  };

  const handleBeginMonitoring = () => {
    if (!cameraChecksPassed) {
      playChime('warning', muted);
      triggerCue(template.approvedVoiceCues.adjustCamera, true);
      return;
    }
    setSafetyState('MONITORING');
    triggerCue(template.approvedVoiceCues.start, true);
  };

  const handleTogglePause = () => {
    if (safetyState === 'MONITORING') {
      setSafetyState('PAUSED');
      triggerCue(template.approvedVoiceCues.rest, true);
    } else if (safetyState === 'PAUSED') {
      setSafetyState('MONITORING');
      triggerCue(template.approvedVoiceCues.start, true);
    }
  };

  const handleTriggerSafetyStop = () => {
    stopBanglaSpeech();
    playChime('safety', muted);
    setSafetyState('STOPPED_SAFETY');
  };

  const handleSaveSafetyReport = () => {
    submitSafetyReport({
      patientId: activePatient.id,
      exerciseId: template.id,
      exerciseNameEn: template.nameEn,
      exerciseNameBn: template.nameBn,
      completedReps,
      prescribedReps: planItem.prescribedReps,
      durationSec: elapsedSec,
      avgConfidence:
        confidenceSamples.length > 0
          ? Math.round(confidenceSamples.reduce((a, b) => a + b, 0) / confidenceSamples.length)
          : Math.round(confidenceScore * 100),
      peakAngleDeg: peakAngle,
      severity: discomfortSeverity,
      patientNote: discomfortNote,
      consentToSave,
    });
    setSafetySubmitted(true);
  };

  const handleSaveCompletedSession = () => {
    if (sessionSaved) {
      onExit();
      return;
    }
    const avgConf =
      confidenceSamples.length > 0
        ? Math.round(confidenceSamples.reduce((a, b) => a + b, 0) / confidenceSamples.length)
        : Math.round(confidenceScore * 100);

    recordSession({
      patientId: activePatient.id,
      patientName: activePatient.name,
      exerciseId: template.id,
      exerciseNameEn: template.nameEn,
      exerciseNameBn: template.nameBn,
      date: new Date().toISOString(),
      status: completedReps >= planItem.prescribedReps ? 'completed' : 'partial',
      completedReps,
      prescribedReps: planItem.prescribedReps,
      durationSec: Math.max(elapsedSec, 15),
      avgConfidence: avgConf,
      peakAngleDeg: peakAngle,
      discomfortReported: false,
      technicalIssues: techIssuesEncountered,
      therapistReviewed: false,
    });
    setSessionSaved(true);
  };

  // Compute simulated skeleton coords via shared poseGeometry for all 11 exercises
  const simPose = useMemo(
    () => computeExercisePose(template.id, currentAngle, startAngle, targetAngle),
    [template.id, currentAngle, startAngle, targetAngle]
  );

  const badge = STATE_BADGE[safetyState];
  const skeletonStroke =
    confidenceBand === 'HIGH'
      ? '#2dd4bf'
      : confidenceBand === 'MEDIUM'
      ? '#f59e0b'
      : '#94a3b8';

  return (
    <div className="space-y-5">
      {/* Top Session Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBackToDemo && (
            <button
              onClick={() => {
                stopBanglaSpeech();
                onBackToDemo();
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer font-bangla"
            >
              ← {bn ? 'ডেমো দেখুন' : 'Back to Demo'}
            </button>
          )}
          <button
            onClick={() => {
              stopBanglaSpeech();
              onExit();
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 text-xs font-bold cursor-pointer font-bangla"
          >
            ← {bn ? 'সব ব্যায়াম' : 'All Exercises'}
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-bangla">
              {bn ? template.nameBn : template.nameEn}
            </h2>
            <p className="text-xs text-slate-500">
              {bn ? template.nameEn : template.nameBn} • Target: {planItem.prescribedReps} reps ({startAngle}° → {targetAngle}°)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold border font-bangla ${badge.cls}`}
          >
            {bn ? badge.labelBn : badge.labelEn}
          </span>

          <button
            onClick={() => {
              setMuted((m) => {
                if (!m) stopBanglaSpeech();
                return !m;
              });
            }}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            title={muted ? 'Unmute Bangla Voice' : 'Mute Bangla Voice'}
          >
            {muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-teal-600" />}
          </button>
        </div>
      </div>

      {/* Main Split Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Camera / Skeleton Canvas + Voice Caption */}
        <div className="lg:col-span-7 space-y-4">
          {/* Input Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-slate-200 px-3 sm:px-4 py-2.5 rounded-2xl">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs">
              <Camera className="w-4 h-4 text-teal-400 shrink-0" />
              <span>
                {bn
                  ? 'অন-ডিভাইস প্রসেসিং (ভিডিও সেভ হয় না)'
                  : 'On-Device Processing (No raw video saved)'}
              </span>
            </div>
            <div className="flex bg-slate-800 p-1 rounded-xl text-xs font-semibold ml-auto">
              <button
                onClick={() => setInputMode('simulator')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  inputMode === 'simulator'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                AI Simulator
              </button>
              <button
                onClick={() => setInputMode('webcam')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  inputMode === 'webcam'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Live Camera
              </button>
            </div>
          </div>

          {/* Camera Viewport */}
          <div className="relative rounded-3xl bg-slate-950 border border-slate-800 overflow-hidden aspect-[4/3] flex items-center justify-center shadow-lg">
            {inputMode === 'webcam' ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none scale-x-[-1]"
                />
                {webcamError && (
                  <div className="absolute inset-0 bg-slate-900/95 p-6 flex flex-col items-center justify-center text-center">
                    <Camera className="w-12 h-12 text-amber-400 mb-3" />
                    <p className="text-white font-bangla text-base max-w-md mb-4">{webcamError}</p>
                    <button
                      onClick={() => setInputMode('simulator')}
                      className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer"
                    >
                      Interactive Simulator চালু করুন
                    </button>
                  </div>
                )}
                {webcamActive && !mediapipeReady && (
                  <div className="absolute top-3 left-3 bg-amber-500/90 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-full">
                    Webcam Live • MediaPipe model loading / offline fallback
                  </div>
                )}
              </>
            ) : (
              /* Interactive Pose Simulator Viewport */
              <svg viewBox="0 0 420 315" className="w-full h-full">
                <defs>
                  <radialGradient id="roomGlow" cx="50%" cy="45%" r="60%">
                    <stop offset="0%" stopColor={simLightingOk ? '#1e293b' : '#090d16'} />
                    <stop offset="100%" stopColor="#020617" />
                  </radialGradient>
                </defs>
                <rect width="420" height="315" fill="url(#roomGlow)" />

                {/* Camera framing guide box */}
                <rect
                  x="28"
                  y="24"
                  width="364"
                  height="267"
                  rx="18"
                  fill="none"
                  stroke={cameraChecksPassed ? 'rgba(45,212,191,0.35)' : 'rgba(245,158,11,0.65)'}
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />

                {/* Prop & Skeleton Overlay (320x220 pose scaled cleanly into 420x315) */}
                <g
                  opacity={confidenceBand === 'LOW' ? 0.35 : 1}
                  transform={
                    simDistanceOk
                      ? 'translate(10, 12) scale(1.25)'
                      : 'translate(-25, -8) scale(1.48)'
                  }
                >
                  <line x1="25" y1="196" x2="295" y2="196" stroke="#334155" strokeWidth="2" />
                  {simPose.propType === 'mat' && (
                    <rect x="45" y="172" width="235" height="10" rx="5" fill="#334155" />
                  )}
                  {simPose.propType === 'chair-sit' && (
                    <g stroke="#334155" strokeWidth="5" strokeLinecap="round">
                      <line x1="88" y1="68" x2="88" y2="132" />
                      <line x1="88" y1="132" x2="170" y2="132" />
                      <line x1="96" y1="132" x2="96" y2="195" />
                      <line x1="162" y1="132" x2="162" y2="195" />
                    </g>
                  )}
                  {simPose.propType === 'chair-support' && (
                    <g stroke="#334155" strokeWidth="4" strokeLinecap="round">
                      <line x1="215" y1="95" x2="215" y2="195" />
                      <line x1="215" y1="132" x2="255" y2="132" />
                      <line x1="255" y1="132" x2="255" y2="195" />
                    </g>
                  )}

                  <circle
                    cx={simPose.head.x}
                    cy={simPose.head.y}
                    r="12"
                    fill="#0f766e"
                    stroke={skeletonStroke}
                    strokeWidth="2.2"
                  />

                  {simPose.segments.map((seg, i) => (
                    <line
                      key={i}
                      x1={seg.from.x}
                      y1={seg.from.y}
                      x2={seg.to.x}
                      y2={seg.to.y}
                      stroke={seg.width ? '#475569' : skeletonStroke}
                      strokeWidth={seg.width || 7}
                      strokeLinecap="round"
                    />
                  ))}

                  {simPose.landmarks.map(({ pt, label }) => (
                    <g key={label}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="6.5"
                        fill="#0f172a"
                        stroke={skeletonStroke}
                        strokeWidth="3"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 11}
                        textAnchor="middle"
                        fill="#e2e8f0"
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        {label}
                      </text>
                    </g>
                  ))}
                </g>
              </svg>
            )}

            {/* Top HUD Overlays */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border ${
                  confidenceBand === 'HIGH'
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                    : confidenceBand === 'MEDIUM'
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                    : 'bg-slate-900/90 text-slate-300 border-slate-500/40'
                }`}
              >
                Confidence: {Math.round(confidenceScore * 100)}% ({confidenceBand})
              </div>

              <div className="px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-slate-900/80 text-teal-300 border border-teal-500/30 backdrop-blur-md">
                {template.movementParams.trackedJoint} Angle: {currentAngle}°
              </div>
            </div>

            {/* Bottom Voice Caption + Round Sine-Wave Orb Overlay */}
            <div className="absolute bottom-3 left-3 right-3 bg-slate-950/88 backdrop-blur-md border border-slate-700/80 rounded-2xl px-3.5 py-2 text-white">
              <div className="flex items-center gap-3">
                <VoiceWaveOrb
                  compact
                  size="sm"
                  promptText={bn ? activeCue.bn : activeCue.en}
                  language={language}
                  muted={muted}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm sm:text-base font-bold font-bangla text-teal-200 leading-snug">
                    “{bn ? activeCue.bn : activeCue.en}”
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5 truncate">
                    {bn
                      ? `${activeCue.romanized}${showEnglishSubtitles ? ` — ${activeCue.en}` : ''}`
                      : activeCue.bn}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Simulator Controls for Demoing AI + Safety Behavior */}
          {inputMode === 'simulator' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Sliders className="w-4 h-4 text-teal-600" />
                  <span>AI Pose & Camera Simulator Controls (Demo)</span>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPlaySim}
                    onChange={(e) => setAutoPlaySim(e.target.checked)}
                    className="accent-teal-600 rounded"
                  />
                  Auto-play Reps
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Manual Joint Angle ({currentAngle}°)
                  </label>
                  <input
                    type="range"
                    min={Math.min(startAngle, targetAngle) - 10}
                    max={Math.max(startAngle, targetAngle) + 10}
                    value={currentAngle}
                    onChange={(e) => {
                      setAutoPlaySim(false);
                      const v = Number(e.target.value);
                      setSimAngle(v);
                      setCurrentAngle(v);
                    }}
                    className="w-full accent-teal-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Simulate Confidence State
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['high', 'medium', 'low'] as const).map((level) => (
                      <button
                        key={level}
                        onClick={() => setSimConfidencePreset(level)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold capitalize cursor-pointer border ${
                          simConfidencePreset === level
                            ? level === 'high'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : level === 'medium'
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-slate-700 text-white border-slate-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => setSimLightingOk((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    simLightingOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Lighting: {simLightingOk ? 'OK' : 'Poor'}
                </button>
                <button
                  onClick={() => setSimDistanceOk((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    simDistanceOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Distance: {simDistanceOk ? 'OK' : 'Too Close'}
                </button>
                <button
                  onClick={() => setSimOrientationOk((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    simOrientationOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Side Angle: {simOrientationOk ? 'OK' : 'Misaligned'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Rep Counter, State Machine Actions & Patient Safety Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Rep Counter Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-bangla">
                {bn ? 'পুনরাবৃত্তি গণনা (Reps)' : 'Repetition Counter'}
              </span>
              <span className="text-xs font-mono font-semibold text-slate-500">
                {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-5xl font-extrabold text-teal-700">{completedReps}</span>
              <span className="text-xl font-semibold text-slate-400 font-bangla">
                / {planItem.prescribedReps} {bn ? 'টি' : 'reps'}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-teal-600 transition-all duration-300 rounded-full"
                style={{
                  width: `${Math.min(100, (completedReps / planItem.prescribedReps) * 100)}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Phase: <strong className="text-slate-900">{repPhase}</strong>
              </span>
              <span>
                Peak Angle: <strong className="text-teal-700">{peakAngle}°</strong>
              </span>
            </div>
          </div>

          {/* Confidence-Aware AI Banner */}
          <div
            className={`rounded-2xl p-4 border ${
              confidenceBand === 'HIGH'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : confidenceBand === 'MEDIUM'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {confidenceBand === 'HIGH' ? (
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-bold font-bangla">
                  {bn
                    ? confidenceBand === 'HIGH'
                      ? 'উচ্চ নিশ্চয়তা — এআই নির্দেশনা সক্রিয়'
                      : confidenceBand === 'MEDIUM'
                      ? 'মাঝারি নিশ্চয়তা — ক্যামেরা সামঞ্জস্য করুন'
                      : 'নিম্ন নিশ্চয়তা — বিশ্লেষণ সাময়িকভাবে স্থগিত'
                    : confidenceBand === 'HIGH'
                    ? 'High Confidence — AI Guidance Active'
                    : confidenceBand === 'MEDIUM'
                    ? 'Medium Confidence — Adjust Camera'
                    : 'Low Confidence — Analysis Paused'}
                </p>
                <p className="text-xs opacity-85 mt-0.5 font-bangla">
                  {bn
                    ? confidenceBand === 'HIGH'
                      ? 'সঠিকভাবে মুভমেন্ট শনাক্ত হচ্ছে।'
                      : confidenceBand === 'MEDIUM'
                      ? 'সঠিক পজিশনিং না পাওয়া পর্যন্ত গণনা স্থগিত।'
                      : 'অস্পষ্ট দৃশ্য—ভুল নির্দেশনা এড়াতে বিশ্লেষণ বন্ধ আছে।'
                    : confidenceBand === 'HIGH'
                    ? 'Rep counting & approved voice cues active.'
                    : confidenceBand === 'MEDIUM'
                    ? 'Rep counting paused until phone position improves.'
                    : 'Analysis paused. No corrective coaching will be given.'}
                </p>
              </div>
            </div>
          </div>

          {/* State Machine Action Panel */}
          {safetyState === 'READY' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 font-bangla text-lg">
                {bn ? 'ধাপ ১: আজকের অবস্থা ও ক্যামেরা পজিশনিং' : 'Step 1: Comfort Check & Camera Setup'}
              </h3>

              {/* Pre-session Comfort Check-in */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-700 font-bangla">
                  {bn
                    ? 'শুরুর আগে: এখন আপনার জয়েন্টে কেমন ব্যথা অনুভব করছেন?'
                    : 'Before starting: How much pain do you feel right now?'}
                </p>
                <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bangla font-bold">
                  {[
                    { val: 0, labelBn: '০ নেই', labelEn: '0 None', cls: 'emerald' },
                    { val: 2, labelBn: '২ হালকা', labelEn: '2 Mild', cls: 'teal' },
                    { val: 5, labelBn: '৫ মাঝারি', labelEn: '5 Mod', cls: 'amber' },
                    { val: 8, labelBn: '৮ তীব্র', labelEn: '8 Severe', cls: 'red' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setPreSessionPain(opt.val)}
                      className={`py-2 px-1.5 rounded-xl border cursor-pointer transition ${
                        preSessionPain === opt.val
                          ? opt.cls === 'red'
                            ? 'bg-red-600 text-white border-red-600'
                            : opt.cls === 'amber'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {bn ? opt.labelBn : opt.labelEn}
                    </button>
                  ))}
                </div>
                {preSessionPain >= 7 && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-bangla">
                    {bn
                      ? `তীব্র ব্যথা থাকলে আজ ব্যায়াম শুরু করবেন না। অনুগ্রহ করে বিশ্রাম নিন এবং আপনার ফিজিওথেরাপিস্ট (${activePatient.assignedTherapistName})-কে জানান।`
                      : `Do not start exercise with severe pain. Please rest and contact ${activePatient.assignedTherapistName}.`}
                  </div>
                )}
              </div>

              <p className="text-sm text-slate-600 font-bangla">
                {bn ? template.cameraGuideBn : template.cameraGuideEn}
              </p>
              {caregiverMode && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-bangla">
                  <strong>{bn ? 'সহায়ক নির্দেশনা:' : 'Caregiver Tip:'}</strong>{' '}
                  {bn
                    ? 'রোগীর পাশে ৪–৫ ফুট দূরে চেয়ার বা টেবিলের উপর ফোন স্থির করে রাখুন।'
                    : 'Place the phone steadily 4–5 feet away on a chair or table.'}
                </div>
              )}
              <button
                onClick={handleStartCameraCheck}
                disabled={preSessionPain >= 7}
                className={`w-full py-4 rounded-2xl font-bold text-base transition font-bangla ${
                  preSessionPain >= 7
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-teal-700 hover:bg-teal-800 text-white shadow-md cursor-pointer'
                }`}
              >
                {preSessionPain >= 7
                  ? bn
                    ? 'তীব্র ব্যথার কারণে ব্যায়াম স্থগিত (বিশ্রাম নিন)'
                    : 'Session Blocked Due to Severe Pain (Rest)'
                  : bn
                  ? 'ক্যামেরা যাচাই শুরু করুন'
                  : 'Start Camera Check'}
              </button>
            </div>
          )}

          {safetyState === 'CAMERA_CHECK' && (
            <div className="bg-white rounded-3xl border border-sky-200 p-5 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 font-bangla text-lg">
                {bn ? 'ক্যামেরা ও দৃশ্যমানতা পরীক্ষা' : 'Camera & Visibility Check'}
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center justify-between">
                  <span className="font-bangla">
                    {bn ? 'শরীরের ল্যান্ডমার্ক' : 'Required Landmarks'} ({template.requiredLandmarks.join(', ')})
                  </span>
                  <span className={confidenceScore >= 0.5 ? 'text-emerald-600 font-bold' : 'text-red-600 font-bold'}>
                    {confidenceScore >= 0.5 ? (bn ? '✓ দৃশ্যমান' : '✓ Visible') : bn ? '✕ অস্পষ্ট' : '✕ Unclear'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-bangla">
                    {bn ? 'ক্যামেরা দূরত্ব ও কোণ' : 'Camera Distance & Angle'}
                  </span>
                  <span className={simDistanceOk && simOrientationOk ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    {simDistanceOk && simOrientationOk
                      ? bn
                        ? '✓ সঠিক'
                        : '✓ Good'
                      : bn
                      ? '⚠ ফোনটি একটু পিছনে নিন'
                      : '⚠ Move phone back'}
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-bangla">{bn ? 'পর্যাপ্ত আলো' : 'Lighting'}</span>
                  <span className={simLightingOk ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    {simLightingOk ? (bn ? '✓ পর্যাপ্ত' : '✓ Good') : bn ? '⚠ আলো কম' : '⚠ Low light'}
                  </span>
                </li>
              </ul>

              <button
                onClick={handleBeginMonitoring}
                disabled={!cameraChecksPassed}
                className={`w-full py-4 rounded-2xl font-bold text-base transition font-bangla ${
                  cameraChecksPassed
                    ? 'bg-teal-700 hover:bg-teal-800 text-white shadow-md cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                {cameraChecksPassed
                  ? bn
                    ? 'ব্যায়াম শুরু করুন'
                    : 'Start Exercise'
                  : bn
                  ? 'ক্যামেরা ঠিক না হওয়া পর্যন্ত অপেক্ষা করুন'
                  : 'Waiting for Camera Check to Pass'}
              </button>
            </div>
          )}

          {(safetyState === 'MONITORING' || safetyState === 'PAUSED') && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="grid grid-cols-2 gap-3 font-bangla">
                <button
                  onClick={handleTogglePause}
                  className="py-3.5 px-4 rounded-2xl border-2 border-slate-200 hover:bg-slate-50 font-bold text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {safetyState === 'MONITORING' ? (
                    <>
                      <Pause className="w-5 h-5" /> {bn ? 'বিরতি নিন' : 'Pause'}
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 text-teal-600" /> {bn ? 'আবার শুরু' : 'Resume'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    playChime('complete', muted);
                    triggerCue(template.approvedVoiceCues.complete, true);
                    setSafetyState('SESSION_COMPLETE');
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" /> {bn ? 'শেষ করুন' : 'Finish'}
                </button>
              </div>
            </div>
          )}

          {safetyState === 'SESSION_COMPLETE' && (
            <div className="bg-emerald-50 rounded-3xl border border-emerald-200 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="font-bold text-emerald-950 font-bangla text-lg">
                    {bn ? 'সেশন সম্পন্ন হয়েছে!' : 'Session Complete!'}
                  </h3>
                  <p className="text-xs text-emerald-800">
                    {completedReps} / {planItem.prescribedReps} reps recorded • Peak {peakAngle}°
                  </p>
                </div>
              </div>
              <p className="text-xs text-emerald-800 bg-white/70 p-2.5 rounded-xl font-bangla">
                {bn
                  ? 'নোট: এই তথ্য শুধুমাত্র আপনার ব্যায়ামে অংশগ্রহণের রেকর্ড—ক্লিনিক্যাল সুস্থতার চূড়ান্ত প্রমাণ নয়।'
                  : 'Note: This records exercise participation, not clinical proof of recovery.'}
              </p>
              {!sessionSaved ? (
                <button
                  onClick={handleSaveCompletedSession}
                  className="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer font-bangla"
                >
                  {bn ? 'থেরাপিস্টের জন্য সেভ করুন' : 'Save Session for Therapist'}
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 text-center font-bangla">
                    ✓ {bn ? 'সেশন সফলভাবে সেভ হয়েছে!' : 'Session saved successfully!'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-bangla">
                    {onViewHistory && (
                      <button
                        onClick={onViewHistory}
                        className="py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs cursor-pointer"
                      >
                        {bn ? 'ইতিহাস দেখুন' : 'View History'}
                      </button>
                    )}
                    <button
                      onClick={onExit}
                      className="py-3 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 font-bold text-xs cursor-pointer"
                    >
                      {bn ? 'ব্যায়াম তালিকায় ফিরুন' : 'Back to Exercises'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {safetyState === 'STOPPED_SAFETY' && (
            <div className="bg-red-50 rounded-3xl border-2 border-red-300 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-red-900 font-bangla text-lg">
                    {bn ? 'ব্যায়াম নিরাপদভাবে বন্ধ করা হয়েছে' : 'Exercise Safely Stopped'}
                  </h3>
                  <p className="text-xs text-red-800 mt-1 font-bangla">
                    {bn
                      ? `অনুগ্রহ করে ব্যায়াম চালিয়ে যাবেন না। আপনার ফিজিওথেরাপিস্ট (${activePatient.assignedTherapistName})-এর সাথে যোগাযোগ করুন।`
                      : `Please do not continue exercising. Contact your physiotherapist (${activePatient.assignedTherapistName}).`}
                  </p>
                </div>
              </div>

              {!safetySubmitted ? (
                <div className="space-y-3 bg-white p-4 rounded-2xl border border-red-200">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5 font-bangla">
                      {bn ? 'অস্বস্তির মাত্রা' : 'Discomfort Level'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['mild', 'moderate', 'severe'] as const).map((sev) => (
                        <button
                          key={sev}
                          onClick={() => setDiscomfortSeverity(sev)}
                          className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                            discomfortSeverity === sev
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {sev}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1 font-bangla">
                      {bn ? 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)' : 'Brief Note (Optional)'}
                    </label>
                    <textarea
                      rows={2}
                      value={discomfortNote}
                      onChange={(e) => setDiscomfortNote(e.target.value)}
                      placeholder={
                        bn ? 'কোথায় ব্যথা বা টান অনুভব করছেন?' : 'Where did you feel discomfort?'
                      }
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-sm font-bangla"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer font-bangla">
                    <input
                      type="checkbox"
                      checked={consentToSave}
                      onChange={(e) => setConsentToSave(e.target.checked)}
                      className="accent-red-600"
                    />
                    {bn
                      ? 'আমি সম্মতি দিচ্ছি যে এই তথ্যটি আমার থেরাপিস্টকে জানানো হোক।'
                      : 'I consent to share this report with my physiotherapist.'}
                  </label>
                  <button
                    onClick={handleSaveSafetyReport}
                    className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm cursor-pointer font-bangla"
                  >
                    {bn ? 'রিপোর্ট পাঠান ও থামুন' : 'Submit Safety Event & Stop'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-white border border-red-200 text-sm text-red-900 font-bangla">
                    {bn
                      ? 'থেরাপিস্ট ড্যাশবোর্ডে নিরাপত্তা বার্তা পাঠানো হয়েছে। থেরাপিস্ট পর্যালোচনা না করা পর্যন্ত এই ব্যায়াম স্থগিত থাকবে।'
                      : 'Safety report sent to therapist dashboard. Exercise remains paused until therapist review.'}
                  </div>
                  <button
                    onClick={onExit}
                    className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold text-sm cursor-pointer font-bangla"
                  >
                    {bn ? 'হোমে ফিরে যান' : 'Return Home'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Always-accessible Red Pain/Discomfort Stop Button */}
          {safetyState !== 'STOPPED_SAFETY' && safetyState !== 'SESSION_COMPLETE' && (
            <button
              onClick={handleTriggerSafetyStop}
              className="w-full py-4 px-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-base shadow-md flex items-center justify-center gap-2.5 cursor-pointer transition"
            >
              <AlertOctagon className="w-6 h-6" />
              <span className="font-bangla">
                {bn ? 'ব্যথা বা অস্বস্তি হচ্ছে — এখনই থামান' : 'Pain or Discomfort — Stop Now'}
              </span>
            </button>
          )}

          {safetyState !== 'READY' && safetyState !== 'STOPPED_SAFETY' && (
            <button
              onClick={() => {
                setSafetyState('READY');
                setCompletedReps(0);
                setElapsedSec(0);
                setSessionSaved(false);
                repPhaseRef.current = 'INITIAL';
                setRepPhase('INITIAL');
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Session
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
