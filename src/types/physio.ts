export type UserRole = 'patient' | 'therapist';

export type SafetyState =
  | 'READY'
  | 'CAMERA_CHECK'
  | 'MONITORING'
  | 'PAUSED'
  | 'STOPPED_SAFETY'
  | 'SESSION_COMPLETE';

export type ConfidenceBand = 'HIGH' | 'MEDIUM' | 'LOW';

export type RepPhase = 'INITIAL' | 'MOVING_UP' | 'TARGET_HOLD' | 'RETURNING';

export type LandmarkName = 'Shoulder' | 'Elbow' | 'Wrist' | 'Hip' | 'Knee' | 'Ankle';

export type ExerciseId =
  | 'sit-to-stand'
  | 'seated-knee-extension'
  | 'standing-knee-bend'
  | 'shoulder-side-raise'
  | 'shoulder-forward-raise'
  | 'elbow-bend'
  | 'standing-side-leg-raise'
  | 'mini-squat'
  | 'marching-in-place'
  | 'straight-leg-raise'
  | 'bridge-lying';

export interface VoiceCue {
  id: string;
  bn: string;
  romanized: string;
  en: string;
}

export interface MovementTemplate {
  trackedJoint: 'Knee' | 'Hip' | 'Shoulder' | 'Elbow';
  startAngle: number;
  targetAngle: number;
  toleranceDeg: number;
  holdSeconds: number;
  highConfidenceMin: number;
  mediumConfidenceMin: number;
}

export interface ExerciseTemplate {
  id: ExerciseId;
  nameEn: string;
  nameBn: string;
  category: string;
  cameraView: 'Side' | 'Front' | 'Front or angled';
  difficulty: 'Easy' | 'Medium' | 'Medium to hard';
  measuredMetricsEn: string;
  measuredMetricsBn: string;
  descriptionEn: string;
  descriptionBn: string;
  stepsBn: string[];
  stepsEn: string[];
  precautionsBn: string[];
  precautionsEn: string[];
  cameraGuideBn: string;
  cameraGuideEn: string;
  requiredLandmarks: LandmarkName[];
  movementParams: MovementTemplate;
  approvedVoiceCues: {
    start: VoiceCue;
    goodRep: VoiceCue;
    slowDown: VoiceCue;
    adjustCamera: VoiceCue;
    lowConfidence: VoiceCue;
    rest: VoiceCue;
    complete: VoiceCue;
  };
  clinicalApprovedBy: string;
  lastApprovedDate: string;
}

export interface AssignedExercisePlanItem {
  templateId: ExerciseId;
  enabled: boolean;
  prescribedReps: number;
  prescribedSets: number;
  sessionsPerWeek: number;
  customStartAngle: number;
  customTargetAngle: number;
  therapistNotesBn: string;
  therapistNotesEn: string;
}

export interface PatientProfile {
  id: string;
  name: string;
  nameBn: string;
  age: number;
  phone: string;
  conditionEn: string;
  conditionBn: string;
  assignedTherapistId: string;
  assignedTherapistName: string;
  clinicName: string;
  caregiverName?: string;
  consentGiven: boolean;
  consentDate: string;
  safetyHoldActive: boolean;
  safetyHoldReason?: string;
  scheduledSessionsPerWeek: number;
  plan: AssignedExercisePlanItem[];
}

export interface TherapistProfile {
  id: string;
  name: string;
  credentials: string;
  clinicName: string;
  bpaRegNo: string;
}

export interface SessionRecord {
  id: string;
  patientId: string;
  patientName: string;
  exerciseId: ExerciseId;
  exerciseNameEn: string;
  exerciseNameBn: string;
  date: string; // ISO string
  status: 'completed' | 'missed' | 'stopped_safety' | 'partial';
  completedReps: number;
  prescribedReps: number;
  durationSec: number;
  avgConfidence: number; // 0-100
  peakAngleDeg: number;
  discomfortReported: boolean;
  discomfortSeverity?: 'mild' | 'moderate' | 'severe';
  discomfortNote?: string;
  technicalIssues: string[];
  therapistReviewed: boolean;
  therapistReviewNote?: string;
}

export interface TechnicalEvent {
  id: string;
  patientId: string;
  patientName: string;
  exerciseNameEn: string;
  timestamp: string;
  issueType:
    | 'low_confidence_pause'
    | 'camera_distance'
    | 'poor_lighting'
    | 'landmark_occluded';
  detail: string;
  confidenceScore: number;
}

export interface SafetyReport {
  id: string;
  sessionId: string;
  patientId: string;
  patientName: string;
  exerciseNameEn: string;
  timestamp: string;
  severity: 'mild' | 'moderate' | 'severe';
  patientNote: string;
  consentToSave: boolean;
  status: 'open' | 'follow_up_scheduled' | 'cleared';
  therapistResolutionNote?: string;
  resolvedAt?: string;
}
