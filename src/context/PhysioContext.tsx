import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_THERAPIST,
  INITIAL_EXERCISE_TEMPLATES,
  INITIAL_PATIENTS,
  INITIAL_SAFETY_REPORTS,
  INITIAL_SESSIONS,
  INITIAL_TECH_EVENTS,
} from '../data/seedData';
import {
  AssignedExercisePlanItem,
  ExerciseTemplate,
  PatientProfile,
  SafetyReport,
  SessionRecord,
  TechnicalEvent,
  TherapistProfile,
  UserRole,
} from '../types/physio';
import { stopBanglaSpeech } from '../utils/voiceEngine';

interface PhysioContextValue {
  role: UserRole | null;
  setRole: (role: UserRole | null) => void;
  activePatientId: string;
  setActivePatientId: (id: string) => void;
  activePatient: PatientProfile;
  therapist: TherapistProfile;
  patients: PatientProfile[];
  templates: ExerciseTemplate[];
  sessions: SessionRecord[];
  safetyReports: SafetyReport[];
  techEvents: TechnicalEvent[];
  caregiverMode: boolean;
  setCaregiverMode: (val: boolean) => void;
  language: 'bn' | 'en';
  setLanguage: (lang: 'bn' | 'en') => void;
  toggleLanguage: () => void;
  showEnglishSubtitles: boolean;
  setShowEnglishSubtitles: (val: boolean) => void;
  deepLinkExerciseId: ExerciseTemplate['id'] | null;
  setDeepLinkExerciseId: (id: ExerciseTemplate['id'] | null) => void;
  openFromQrLink: (patientId: string, exerciseId?: ExerciseTemplate['id']) => void;

  registerPatient: (input: {
    name: string;
    nameBn: string;
    age: number;
    phone: string;
    conditionEn: string;
    conditionBn: string;
    caregiverName?: string;
  }) => PatientProfile;

  updatePatientPlanItem: (
    patientId: string,
    templateId: ExerciseTemplate['id'],
    patch: Partial<AssignedExercisePlanItem>
  ) => void;

  updateExerciseTemplate: (
    templateId: ExerciseTemplate['id'],
    patch: Partial<ExerciseTemplate>
  ) => void;

  updatePatientConsent: (patientId: string, consent: boolean) => void;

  recordSession: (session: Omit<SessionRecord, 'id'>) => SessionRecord;

  logTechnicalEvent: (event: Omit<TechnicalEvent, 'id'>) => void;

  submitSafetyReport: (params: {
    patientId: string;
    exerciseId: ExerciseTemplate['id'];
    exerciseNameEn: string;
    exerciseNameBn: string;
    completedReps: number;
    prescribedReps: number;
    durationSec: number;
    avgConfidence: number;
    peakAngleDeg: number;
    severity: 'mild' | 'moderate' | 'severe';
    patientNote: string;
    consentToSave: boolean;
  }) => void;

  resolveSafetyReport: (
    reportId: string,
    status: 'follow_up_scheduled' | 'cleared',
    note: string
  ) => void;

  markSessionReviewed: (sessionId: string, note?: string) => void;

  deletePatientSessionData: (patientId: string) => void;

  resetDemoData: () => void;
}

const STORAGE_KEY = 'physiobondhu_state_v1';

interface PersistedState {
  patients: PatientProfile[];
  templates: ExerciseTemplate[];
  sessions: SessionRecord[];
  safetyReports: SafetyReport[];
  techEvents: TechnicalEvent[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.patients?.length && parsed.templates?.length) {
        const validIds = new Set(INITIAL_EXERCISE_TEMPLATES.map((f) => f.id));

        // Keep only the 11 canonical templates (migrating away legacy 'seated-marching')
        const storedById = new Map(
          parsed.templates
            .filter((t) => validIds.has(t.id))
            .map((t) => [t.id, t])
        );
        const mergedTemplates = INITIAL_EXERCISE_TEMPLATES.map((fresh) => {
          const old = storedById.get(fresh.id);
          return old
            ? {
                ...fresh,
                ...old,
                cameraView: fresh.cameraView,
                difficulty: fresh.difficulty,
                measuredMetricsEn: fresh.measuredMetricsEn,
                measuredMetricsBn: fresh.measuredMetricsBn,
              }
            : fresh;
        });

        const mergedPatients = parsed.patients.map((p) => {
          // Remap legacy 'seated-marching' -> 'marching-in-place' and deduplicate
          const remapped = new Map<ExerciseTemplate['id'], AssignedExercisePlanItem>();
          p.plan.forEach((item) => {
            const rawId = item.templateId as string;
            const targetId: ExerciseTemplate['id'] =
              rawId === 'seated-marching' ? 'marching-in-place' : item.templateId;
            if (validIds.has(targetId) && !remapped.has(targetId)) {
              remapped.set(targetId, { ...item, templateId: targetId });
            }
          });

          const fullPlan = mergedTemplates.map((t) => {
            const existing = remapped.get(t.id);
            if (existing) return existing;
            return {
              templateId: t.id,
              enabled: false,
              prescribedReps: t.difficulty === 'Easy' ? 10 : 8,
              prescribedSets: 2,
              sessionsPerWeek: 5,
              customStartAngle: t.movementParams.startAngle,
              customTargetAngle: t.movementParams.targetAngle,
              therapistNotesBn: 'চিকিৎসকের নির্দেশনা অনুযায়ী ব্যথামুক্ত পরিসরে ধীরে করুন।',
              therapistNotesEn: 'Perform slowly within pain-free range per clinical protocol.',
            };
          });
          return { ...p, plan: fullPlan };
        });

        const mergedSessions = (parsed.sessions || []).map((s) => {
          const rawId = s.exerciseId as string;
          if (rawId === 'seated-marching') {
            return {
              ...s,
              exerciseId: 'marching-in-place' as ExerciseTemplate['id'],
              exerciseNameEn: 'Marching in Place',
              exerciseNameBn: 'এক জায়গায় দাঁড়িয়ে মার্চিং',
            };
          }
          return s;
        });

        return {
          ...parsed,
          templates: mergedTemplates,
          patients: mergedPatients,
          sessions: mergedSessions,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    patients: INITIAL_PATIENTS,
    templates: INITIAL_EXERCISE_TEMPLATES,
    sessions: INITIAL_SESSIONS,
    safetyReports: INITIAL_SAFETY_REPORTS,
    techEvents: INITIAL_TECH_EVENTS,
  };
}

function parseHashState(): {
  role: UserRole | null;
  pid: string | null;
  ex: ExerciseTemplate['id'] | null;
} {
  if (typeof window === 'undefined') return { role: null, pid: null, ex: null };
  const raw = window.location.hash;
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart.toLowerCase();
  const role: UserRole | null =
    path === '#/patient' ? 'patient' : path === '#/therapist' ? 'therapist' : null;
  const params = new URLSearchParams(queryPart || '');
  const pid = params.get('pid');
  const exParam = params.get('ex');
  const validEx = INITIAL_EXERCISE_TEMPLATES.map((t) => t.id);
  const ex = validEx.includes(exParam as ExerciseTemplate['id'])
    ? (exParam as ExerciseTemplate['id'])
    : null;
  return { role, pid, ex };
}

const PhysioContext = createContext<PhysioContextValue | null>(null);

export const PhysioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = loadInitialState();
  const initialHash = parseHashState();

  const [role, setRoleState] = useState<UserRole | null>(initialHash.role);
  const [activePatientId, setActivePatientId] = useState<string>(
    initialHash.pid && initial.patients.some((p) => p.id === initialHash.pid)
      ? initialHash.pid
      : initial.patients[0]?.id ?? 'PB-1042'
  );
  const [deepLinkExerciseId, setDeepLinkExerciseId] = useState<ExerciseTemplate['id'] | null>(
    initialHash.ex
  );

  const setRole = useCallback((nextRole: UserRole | null) => {
    stopBanglaSpeech();
    setRoleState(nextRole);
    if (typeof window !== 'undefined') {
      const targetHash =
        nextRole === 'patient'
          ? '#/patient'
          : nextRole === 'therapist'
          ? '#/therapist'
          : '#/portal';
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openFromQrLink = useCallback(
    (patientId: string, exerciseId?: ExerciseTemplate['id']) => {
      stopBanglaSpeech();
      setActivePatientId(patientId);
      setDeepLinkExerciseId(exerciseId ?? null);
      setRoleState('patient');
      if (typeof window !== 'undefined') {
        const q = new URLSearchParams({ pid: patientId });
        if (exerciseId) q.set('ex', exerciseId);
        window.location.hash = `#/patient?${q.toString()}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  useEffect(() => {
    const onHashChange = () => {
      stopBanglaSpeech();
      const parsed = parseHashState();
      setRoleState(parsed.role);
      if (parsed.pid) setActivePatientId(parsed.pid);
      if (parsed.ex) setDeepLinkExerciseId(parsed.ex);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const [patients, setPatients] = useState<PatientProfile[]>(initial.patients);
  const [templates, setTemplates] = useState<ExerciseTemplate[]>(initial.templates);
  const [sessions, setSessions] = useState<SessionRecord[]>(initial.sessions);
  const [safetyReports, setSafetyReports] = useState<SafetyReport[]>(initial.safetyReports);
  const [techEvents, setTechEvents] = useState<TechnicalEvent[]>(initial.techEvents);
  const [caregiverMode, setCaregiverMode] = useState<boolean>(false);
  const [language, setLanguageState] = useState<'bn' | 'en'>(() => {
    try {
      const saved = localStorage.getItem('physiobondhu_lang_v1');
      if (saved === 'en' || saved === 'bn') return saved;
    } catch {
      // ignore
    }
    return 'bn';
  });
  const [showEnglishSubtitles, setShowEnglishSubtitles] = useState<boolean>(true);

  const setLanguage = useCallback((lang: 'bn' | 'en') => {
    setLanguageState(lang);
    try {
      localStorage.setItem('physiobondhu_lang_v1', lang);
    } catch {
      // ignore
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === 'bn' ? 'en' : 'bn';
      try {
        localStorage.setItem('physiobondhu_lang_v1', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        patients,
        templates,
        sessions,
        safetyReports,
        techEvents,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [patients, templates, sessions, safetyReports, techEvents]);

  const activePatient =
    patients.find((p) => p.id === activePatientId) ?? patients[0];

  const registerPatient: PhysioContextValue['registerPatient'] = (input) => {
    const nextNum = 1104 + patients.length;
    const newPatient: PatientProfile = {
      id: `PB-${nextNum}`,
      name: input.name,
      nameBn: input.nameBn || input.name,
      age: input.age,
      phone: input.phone,
      conditionEn: input.conditionEn,
      conditionBn: input.conditionBn || input.conditionEn,
      assignedTherapistId: DEFAULT_THERAPIST.id,
      assignedTherapistName: DEFAULT_THERAPIST.name,
      clinicName: DEFAULT_THERAPIST.clinicName,
      caregiverName: input.caregiverName,
      consentGiven: true,
      consentDate: new Date().toISOString().slice(0, 10),
      safetyHoldActive: false,
      scheduledSessionsPerWeek: 5,
      plan: templates.map((t) => ({
        templateId: t.id,
        enabled: true,
        prescribedReps: 10,
        prescribedSets: 2,
        sessionsPerWeek: 5,
        customStartAngle: t.movementParams.startAngle,
        customTargetAngle: t.movementParams.targetAngle,
        therapistNotesBn: 'চিকিৎসকের নির্দেশনা অনুযায়ী ধীরে ধীরে করুন।',
        therapistNotesEn: 'Perform slowly per clinical protocol.',
      })),
    };
    setPatients((prev) => [newPatient, ...prev]);
    return newPatient;
  };

  const updatePatientPlanItem: PhysioContextValue['updatePatientPlanItem'] = (
    patientId,
    templateId,
    patch
  ) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== patientId) return p;
        return {
          ...p,
          plan: p.plan.map((item) =>
            item.templateId === templateId ? { ...item, ...patch } : item
          ),
        };
      })
    );
  };

  const updateExerciseTemplate: PhysioContextValue['updateExerciseTemplate'] = (
    templateId,
    patch
  ) => {
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === templateId
          ? {
              ...t,
              ...patch,
              lastApprovedDate: new Date().toISOString().slice(0, 10),
            }
          : t
      )
    );
  };

  const updatePatientConsent: PhysioContextValue['updatePatientConsent'] = (
    patientId,
    consent
  ) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId
          ? {
              ...p,
              consentGiven: consent,
              consentDate: new Date().toISOString().slice(0, 10),
            }
          : p
      )
    );
  };

  const recordSession: PhysioContextValue['recordSession'] = (sessionInput) => {
    const newSession: SessionRecord = {
      ...sessionInput,
      id: `SES-${Date.now().toString().slice(-5)}`,
    };
    setSessions((prev) => [newSession, ...prev]);
    return newSession;
  };

  const logTechnicalEvent: PhysioContextValue['logTechnicalEvent'] = (eventInput) => {
    const newEvent: TechnicalEvent = {
      ...eventInput,
      id: `TEC-${Date.now().toString().slice(-5)}`,
    };
    setTechEvents((prev) => [newEvent, ...prev]);
  };

  const submitSafetyReport: PhysioContextValue['submitSafetyReport'] = (params) => {
    const patient = patients.find((p) => p.id === params.patientId);
    const patientName = patient?.name ?? 'Patient';
    const nowIso = new Date().toISOString();

    if (params.consentToSave) {
      const sessionId = `SES-${Date.now().toString().slice(-5)}`;
      const session: SessionRecord = {
        id: sessionId,
        patientId: params.patientId,
        patientName,
        exerciseId: params.exerciseId,
        exerciseNameEn: params.exerciseNameEn,
        exerciseNameBn: params.exerciseNameBn,
        date: nowIso,
        status: 'stopped_safety',
        completedReps: params.completedReps,
        prescribedReps: params.prescribedReps,
        durationSec: params.durationSec,
        avgConfidence: params.avgConfidence,
        peakAngleDeg: params.peakAngleDeg,
        discomfortReported: true,
        discomfortSeverity: params.severity,
        discomfortNote: params.patientNote,
        technicalIssues: [],
        therapistReviewed: false,
      };
      setSessions((prev) => [session, ...prev]);

      const report: SafetyReport = {
        id: `SAF-${Date.now().toString().slice(-5)}`,
        sessionId,
        patientId: params.patientId,
        patientName,
        exerciseNameEn: params.exerciseNameEn,
        timestamp: nowIso,
        severity: params.severity,
        patientNote:
          params.patientNote || 'Patient triggered safety pain/discomfort stop during session.',
        consentToSave: true,
        status: 'open',
      };
      setSafetyReports((prev) => [report, ...prev]);
    }

    // Require professional review before resuming assigned exercise
    setPatients((prev) =>
      prev.map((p) =>
        p.id === params.patientId
          ? {
              ...p,
              safetyHoldActive: true,
              safetyHoldReason: `Pain/discomfort (${params.severity}) reported during ${params.exerciseNameEn}. Awaiting physiotherapist review.`,
            }
          : p
      )
    );
  };

  const resolveSafetyReport: PhysioContextValue['resolveSafetyReport'] = (
    reportId,
    status,
    note
  ) => {
    const target = safetyReports.find((r) => r.id === reportId);
    setSafetyReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status,
              therapistResolutionNote: note,
              resolvedAt: new Date().toISOString(),
            }
          : r
      )
    );

    if (target) {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === target.sessionId
            ? { ...s, therapistReviewed: true, therapistReviewNote: note }
            : s
        )
      );

      if (status === 'cleared') {
        setPatients((prev) =>
          prev.map((p) =>
            p.id === target.patientId
              ? { ...p, safetyHoldActive: false, safetyHoldReason: undefined }
              : p
          )
        );
      }
    }
  };

  const markSessionReviewed: PhysioContextValue['markSessionReviewed'] = (
    sessionId,
    note
  ) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, therapistReviewed: true, therapistReviewNote: note }
          : s
      )
    );
  };

  const deletePatientSessionData: PhysioContextValue['deletePatientSessionData'] = (
    patientId
  ) => {
    setSessions((prev) => prev.filter((s) => s.patientId !== patientId));
    setSafetyReports((prev) => prev.filter((r) => r.patientId !== patientId));
    setTechEvents((prev) => prev.filter((e) => e.patientId !== patientId));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPatients(INITIAL_PATIENTS);
    setTemplates(INITIAL_EXERCISE_TEMPLATES);
    setSessions(INITIAL_SESSIONS);
    setSafetyReports(INITIAL_SAFETY_REPORTS);
    setTechEvents(INITIAL_TECH_EVENTS);
    setActivePatientId(INITIAL_PATIENTS[0].id);
  };

  return (
    <PhysioContext.Provider
      value={{
        role,
        setRole,
        activePatientId,
        setActivePatientId,
        activePatient,
        therapist: DEFAULT_THERAPIST,
        patients,
        templates,
        sessions,
        safetyReports,
        techEvents,
        caregiverMode,
        setCaregiverMode,
        language,
        setLanguage,
        toggleLanguage,
        showEnglishSubtitles,
        setShowEnglishSubtitles,
        deepLinkExerciseId,
        setDeepLinkExerciseId,
        openFromQrLink,
        registerPatient,
        updatePatientPlanItem,
        updateExerciseTemplate,
        updatePatientConsent,
        recordSession,
        logTechnicalEvent,
        submitSafetyReport,
        resolveSafetyReport,
        markSessionReviewed,
        deletePatientSessionData,
        resetDemoData,
      }}
    >
      {children}
    </PhysioContext.Provider>
  );
};

export function usePhysio() {
  const ctx = useContext(PhysioContext);
  if (!ctx) {
    throw new Error('usePhysio must be used within PhysioProvider');
  }
  return ctx;
}
