import React, { useEffect, useState } from 'react';
import { ExerciseTemplate } from '../types/physio';

interface Props {
  exerciseId: ExerciseTemplate['id'];
  startAngle: number;
  targetAngle: number;
  playing?: boolean;
}

export const ExerciseDemoSvg: React.FC<Props> = ({
  exerciseId,
  startAngle,
  targetAngle,
  playing = true,
}) => {
  const [progress, setProgress] = useState(0); // 0 to 1 smooth wave

  useEffect(() => {
    if (!playing) return;
    let frameId: number;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      // 4-second cycle: 0->1 (1.5s), hold (1s), 1->0 (1.5s)
      const cycle = elapsed % 4;
      let p = 0;
      if (cycle < 1.5) {
        p = cycle / 1.5;
      } else if (cycle < 2.5) {
        p = 1;
      } else {
        p = 1 - (cycle - 2.5) / 1.5;
      }
      // smooth ease
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
      setProgress(eased);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [playing]);

  const currentAngle = Math.round(startAngle + (targetAngle - startAngle) * progress);

  // Compute skeleton joint coordinates inside 320x220 viewBox
  let shoulder = { x: 110, y: 55 };
  let hip = { x: 115, y: 120 };
  let knee = { x: 185, y: 120 };
  let ankle = { x: 185, y: 190 };
  let phaseLabel = progress > 0.85 ? 'লক্ষ্য অবস্থান (Target Hold)' : progress > 0.15 ? 'চলমান (Moving)' : 'শুরুর অবস্থান (Start)';

  if (exerciseId === 'seated-knee-extension') {
    shoulder = { x: 105, y: 55 };
    hip = { x: 112, y: 122 };
    knee = { x: 185, y: 122 };
    // Knee angle: 90 deg -> ankle directly below knee; 170 deg -> ankle extended right
    const rad = ((180 - currentAngle) * Math.PI) / 180;
    const shinLen = 70;
    ankle = {
      x: knee.x + Math.cos(rad) * shinLen,
      y: knee.y + Math.sin(rad) * shinLen,
    };
  } else if (exerciseId === 'straight-leg-raise') {
    // Lying supine on mat
    shoulder = { x: 75, y: 160 };
    hip = { x: 145, y: 165 };
    const liftRad = (currentAngle * Math.PI) / 180;
    const thighLen = 65;
    const shinLen = 65;
    knee = {
      x: hip.x + Math.cos(liftRad) * thighLen,
      y: hip.y - Math.sin(liftRad) * thighLen,
    };
    ankle = {
      x: knee.x + Math.cos(liftRad) * shinLen,
      y: knee.y - Math.sin(liftRad) * shinLen,
    };
  } else {
    // seated-marching
    shoulder = { x: 105, y: 55 };
    hip = { x: 112, y: 125 };
    const liftAngleDeg = Math.max(0, currentAngle - startAngle);
    const thighRad = (liftAngleDeg * Math.PI) / 180;
    const thighLen = 70;
    knee = {
      x: hip.x + Math.cos(thighRad) * thighLen,
      y: hip.y - Math.sin(thighRad) * thighLen,
    };
    ankle = {
      x: knee.x - 4,
      y: knee.y + 68,
    };
  }

  return (
    <div className="relative rounded-2xl bg-slate-900 p-4 text-white shadow-inner overflow-hidden border border-slate-800">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          {phaseLabel}
        </span>
        <span className="font-mono text-teal-300 font-semibold">
          Target: {targetAngle}° | Current: {currentAngle}°
        </span>
      </div>

      <svg viewBox="0 0 320 220" className="w-full h-52 select-none">
        {/* Background grid */}
        <defs>
          <pattern id="demoGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="220" fill="url(#demoGrid)" rx="12" />

        {/* Prop: Chair or Mat */}
        {exerciseId === 'straight-leg-raise' ? (
          <g>
            <rect x="45" y="172" width="235" height="10" rx="5" fill="#334155" />
            <circle cx="58" cy="158" r="12" fill="#475569" />
          </g>
        ) : (
          <g stroke="#475569" strokeWidth="5" strokeLinecap="round" fill="none">
            {/* Chair */}
            <line x1="92" y1="65" x2="92" y2="132" />
            <line x1="92" y1="132" x2="178" y2="132" />
            <line x1="100" y1="132" x2="100" y2="195" />
            <line x1="170" y1="132" x2="170" y2="195" />
            <line x1="40" y1="195" x2="290" y2="195" stroke="#334155" strokeWidth="2" />
          </g>
        )}

        {/* Head */}
        <circle
          cx={exerciseId === 'straight-leg-raise' ? shoulder.x - 16 : shoulder.x}
          cy={exerciseId === 'straight-leg-raise' ? shoulder.y - 4 : shoulder.y - 20}
          r="13"
          fill="#0f766e"
          stroke="#5eead4"
          strokeWidth="2"
        />

        {/* Skeleton Bones */}
        <g stroke="#2dd4bf" strokeWidth="7" strokeLinecap="round">
          <line x1={shoulder.x} y1={shoulder.y} x2={hip.x} y2={hip.y} />
          <line x1={hip.x} y1={hip.y} x2={knee.x} y2={knee.y} />
          <line x1={knee.x} y1={knee.y} x2={ankle.x} y2={ankle.y} stroke="#38bdf8" />
        </g>

        {/* Joint Landmarks */}
        {[
          { pt: shoulder, label: 'Shoulder' },
          { pt: hip, label: 'Hip' },
          { pt: knee, label: 'Knee' },
          { pt: ankle, label: 'Ankle' },
        ].map(({ pt, label }) => (
          <g key={label}>
            <circle cx={pt.x} cy={pt.y} r="7" fill="#0f172a" stroke="#5eead4" strokeWidth="3" />
            <text
              x={pt.x}
              y={pt.y - 12}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize="9"
              fontWeight="600"
            >
              {label}
            </text>
          </g>
        ))}

        {/* Angle Badge */}
        <g>
          <rect
            x={knee.x - 22}
            y={knee.y + 12}
            width="44"
            height="18"
            rx="6"
            fill="rgba(15, 118, 110, 0.9)"
          />
          <text
            x={knee.x}
            y={knee.y + 24}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10"
            fontWeight="700"
          >
            {currentAngle}°
          </text>
        </g>
      </svg>
    </div>
  );
};
