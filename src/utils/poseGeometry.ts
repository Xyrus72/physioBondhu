import { ExerciseId } from '../types/physio';

export interface Point2D {
  x: number;
  y: number;
}

export interface JointPose {
  head: Point2D;
  propType: 'chair-sit' | 'chair-support' | 'mat' | 'standing';
  cameraView: 'side' | 'front';
  segments: Array<{
    from: Point2D;
    to: Point2D;
    color?: string;
    width?: number;
  }>;
  landmarks: Array<{
    pt: Point2D;
    label: string;
    highlight?: boolean;
  }>;
}

/**
 * Computes normalized 2D skeleton coordinates inside a 320x220 viewBox
 * for all 11 supported PhysioBondhu exercises.
 */
export function computeExercisePose(
  exerciseId: ExerciseId,
  currentAngle: number,
  startAngle: number,
  targetAngle: number
): JointPose {
  const denom = targetAngle - startAngle;
  const rawP = denom === 0 ? 0 : (currentAngle - startAngle) / denom;
  const p = Math.max(0, Math.min(1, rawP));

  switch (exerciseId) {
    case 'sit-to-stand': {
      // Side view: chair on left; hip rises from seated (125) to standing (102)
      const hip = { x: 118 + p * 32, y: 128 - p * 30 };
      const shoulder = {
        x: hip.x + (1 - Math.abs(p - 0.35)) * 12 - 6,
        y: hip.y - 58,
      };
      const knee = { x: 168 - p * 16, y: 132 + p * 12 };
      const ankle = { x: 158, y: 192 };
      return {
        head: { x: shoulder.x + 2, y: shoulder.y - 18 },
        propType: 'chair-sit',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: knee, color: '#2dd4bf' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip', highlight: true },
          { pt: knee, label: 'Knee', highlight: true },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }

    case 'seated-knee-extension': {
      const shoulder = { x: 105, y: 55 };
      const hip = { x: 112, y: 122 };
      const knee = { x: 185, y: 122 };
      const rad = ((180 - currentAngle) * Math.PI) / 180;
      const shinLen = 70;
      const ankle = {
        x: knee.x + Math.cos(rad) * shinLen,
        y: knee.y + Math.sin(rad) * shinLen,
      };
      return {
        head: { x: shoulder.x, y: shoulder.y - 20 },
        propType: 'chair-sit',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: knee, color: '#2dd4bf' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip' },
          { pt: knee, label: 'Knee', highlight: true },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }

    case 'standing-knee-bend': {
      // Side view standing, knee stays under hip, shin bends backward
      const shoulder = { x: 155, y: 45 };
      const hip = { x: 155, y: 104 };
      const knee = { x: 155, y: 148 };
      const supportAnkle = { x: 162, y: 194 };
      const bendDeg = Math.max(0, 180 - currentAngle);
      const rad = (bendDeg * Math.PI) / 180;
      const ankle = {
        x: knee.x - Math.sin(rad) * 46,
        y: knee.y + Math.cos(rad) * 46,
      };
      return {
        head: { x: shoulder.x, y: shoulder.y - 16 },
        propType: 'chair-support',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: supportAnkle, color: '#475569', width: 5 },
          { from: hip, to: knee, color: '#2dd4bf' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip' },
          { pt: knee, label: 'Knee', highlight: true },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }

    case 'shoulder-side-raise': {
      // Front view: full bilateral shoulders & hips, right arm abducting
      const neck = { x: 160, y: 58 };
      const lShoulder = { x: 132, y: 64 };
      const rShoulder = { x: 188, y: 64 };
      const lHip = { x: 142, y: 122 };
      const rHip = { x: 178, y: 122 };
      const lFoot = { x: 140, y: 192 };
      const rFoot = { x: 180, y: 192 };
      const lHand = { x: 124, y: 122 };

      // Angle from downward vertical (0 deg) up to 95+ deg sideways
      const rad = (currentAngle * Math.PI) / 180;
      const rElbow = {
        x: rShoulder.x + Math.sin(rad) * 34,
        y: rShoulder.y + Math.cos(rad) * 34,
      };
      const rWrist = {
        x: rShoulder.x + Math.sin(rad) * 66,
        y: rShoulder.y + Math.cos(rad) * 66,
      };

      return {
        head: { x: 160, y: 38 },
        propType: 'standing',
        cameraView: 'front',
        segments: [
          { from: lShoulder, to: rShoulder, color: '#2dd4bf' },
          { from: neck, to: { x: 160, y: 122 }, color: '#2dd4bf' },
          { from: lHip, to: rHip, color: '#2dd4bf' },
          { from: lShoulder, to: lHand, color: '#475569', width: 5 },
          { from: lHip, to: lFoot, color: '#475569', width: 5 },
          { from: rHip, to: rFoot, color: '#475569', width: 5 },
          { from: rShoulder, to: rElbow, color: '#38bdf8' },
          { from: rElbow, to: rWrist, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: rShoulder, label: 'Shoulder', highlight: true },
          { pt: rElbow, label: 'Elbow' },
          { pt: rWrist, label: 'Wrist' },
          { pt: rHip, label: 'Hip' },
        ],
      };
    }

    case 'shoulder-forward-raise': {
      // Side view standing, arm lifting forward toward overhead
      const shoulder = { x: 142, y: 58 };
      const hip = { x: 142, y: 120 };
      const ankle = { x: 142, y: 192 };
      const rad = (currentAngle * Math.PI) / 180;
      const elbow = {
        x: shoulder.x + Math.sin(rad) * 36,
        y: shoulder.y + Math.cos(rad) * 36,
      };
      const wrist = {
        x: shoulder.x + Math.sin(rad) * 70,
        y: shoulder.y + Math.cos(rad) * 70,
      };
      return {
        head: { x: shoulder.x + 2, y: shoulder.y - 18 },
        propType: 'standing',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: ankle, color: '#475569', width: 5 },
          { from: shoulder, to: elbow, color: '#38bdf8' },
          { from: elbow, to: wrist, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder', highlight: true },
          { pt: elbow, label: 'Elbow' },
          { pt: wrist, label: 'Wrist' },
          { pt: hip, label: 'Hip' },
        ],
      };
    }

    case 'elbow-bend': {
      // Side view: upper arm vertical down, forearm bending up
      const shoulder = { x: 138, y: 56 };
      const elbow = { x: 138, y: 98 };
      const hip = { x: 136, y: 124 };
      const ankle = { x: 136, y: 192 };
      // currentAngle 165 (straight down) -> 45 (bent up toward shoulder)
      const flexRad = ((180 - currentAngle) * Math.PI) / 180;
      const wrist = {
        x: elbow.x + Math.sin(flexRad) * 42,
        y: elbow.y + Math.cos(flexRad) * 42,
      };
      return {
        head: { x: shoulder.x, y: shoulder.y - 18 },
        propType: 'standing',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#475569', width: 5 },
          { from: hip, to: ankle, color: '#475569', width: 5 },
          { from: shoulder, to: elbow, color: '#2dd4bf' },
          { from: elbow, to: wrist, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: elbow, label: 'Elbow', highlight: true },
          { pt: wrist, label: 'Wrist' },
        ],
      };
    }

    case 'standing-side-leg-raise': {
      // Front view: standing upright, right leg abducting out to side
      const neck = { x: 150, y: 54 };
      const lShoulder = { x: 126, y: 60 };
      const rShoulder = { x: 174, y: 60 };
      const lHip = { x: 134, y: 112 };
      const rHip = { x: 166, y: 112 };
      const lAnkle = { x: 134, y: 192 };
      const rad = (currentAngle * Math.PI) / 180;
      const rKnee = {
        x: rHip.x + Math.sin(rad) * 42,
        y: rHip.y + Math.cos(rad) * 42,
      };
      const rAnkle = {
        x: rHip.x + Math.sin(rad) * 82,
        y: rHip.y + Math.cos(rad) * 82,
      };
      return {
        head: { x: 150, y: 36 },
        propType: 'standing',
        cameraView: 'front',
        segments: [
          { from: lShoulder, to: rShoulder, color: '#2dd4bf' },
          { from: neck, to: { x: 150, y: 112 }, color: '#2dd4bf' },
          { from: lHip, to: rHip, color: '#2dd4bf' },
          { from: lHip, to: lAnkle, color: '#475569', width: 5 },
          { from: rHip, to: rKnee, color: '#38bdf8' },
          { from: rKnee, to: rAnkle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: rShoulder, label: 'Shoulder' },
          { pt: rHip, label: 'Hip', highlight: true },
          { pt: rKnee, label: 'Knee' },
          { pt: rAnkle, label: 'Ankle' },
        ],
      };
    }

    case 'mini-squat': {
      // Side view: hips push back slightly, knees flex shallowly
      const hip = { x: 148 - p * 22, y: 108 + p * 22 };
      const shoulder = { x: hip.x + p * 12, y: hip.y - 58 };
      const knee = { x: 158 + p * 14, y: 152 + p * 4 };
      const ankle = { x: 154, y: 194 };
      return {
        head: { x: shoulder.x + 2, y: shoulder.y - 16 },
        propType: 'standing',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: knee, color: '#2dd4bf' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip', highlight: true },
          { pt: knee, label: 'Knee', highlight: true },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }

    case 'marching-in-place':
    default: {
      // Front-angled view: standing with alternating/lifted right knee
      const neck = { x: 152, y: 54 };
      const lShoulder = { x: 128, y: 60 };
      const rShoulder = { x: 176, y: 60 };
      const lHip = { x: 136, y: 114 };
      const rHip = { x: 168, y: 114 };
      const lAnkle = { x: 136, y: 192 };

      const liftDeg = Math.max(0, currentAngle - startAngle);
      const liftRatio = Math.min(1, liftDeg / 40);
      const rKnee = {
        x: rHip.x + 6,
        y: 154 - liftRatio * 42,
      };
      const rAnkle = {
        x: rKnee.x + 2,
        y: rKnee.y + 42,
      };
      return {
        head: { x: 152, y: 36 },
        propType: 'standing',
        cameraView: 'front',
        segments: [
          { from: lShoulder, to: rShoulder, color: '#2dd4bf' },
          { from: neck, to: { x: 152, y: 114 }, color: '#2dd4bf' },
          { from: lHip, to: rHip, color: '#2dd4bf' },
          { from: lHip, to: lAnkle, color: '#475569', width: 5 },
          { from: rHip, to: rKnee, color: '#38bdf8' },
          { from: rKnee, to: rAnkle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: rShoulder, label: 'Shoulder' },
          { pt: rHip, label: 'Hip', highlight: true },
          { pt: rKnee, label: 'Knee', highlight: true },
          { pt: rAnkle, label: 'Ankle' },
        ],
      };
    }

    case 'straight-leg-raise': {
      const shoulder = { x: 75, y: 160 };
      const hip = { x: 145, y: 165 };
      const liftRad = (currentAngle * Math.PI) / 180;
      const knee = {
        x: hip.x + Math.cos(liftRad) * 65,
        y: hip.y - Math.sin(liftRad) * 65,
      };
      const ankle = {
        x: knee.x + Math.cos(liftRad) * 65,
        y: knee.y - Math.sin(liftRad) * 65,
      };
      return {
        head: { x: shoulder.x - 16, y: shoulder.y - 4 },
        propType: 'mat',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: knee, color: '#38bdf8' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip', highlight: true },
          { pt: knee, label: 'Knee' },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }

    case 'bridge-lying': {
      // Side view supine on mat: knees bent, feet planted, hips lift upward into alignment
      const shoulder = { x: 84, y: 164 };
      const hip = { x: 150, y: 165 - p * 38 };
      const knee = { x: 214, y: 124 };
      const ankle = { x: 230, y: 170 };
      return {
        head: { x: 64, y: 158 },
        propType: 'mat',
        cameraView: 'side',
        segments: [
          { from: shoulder, to: hip, color: '#2dd4bf' },
          { from: hip, to: knee, color: '#38bdf8' },
          { from: knee, to: ankle, color: '#38bdf8' },
        ],
        landmarks: [
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip', highlight: true },
          { pt: knee, label: 'Knee' },
          { pt: ankle, label: 'Ankle' },
        ],
      };
    }
  }
}
