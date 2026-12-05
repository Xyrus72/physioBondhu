import React, { useEffect, useState } from 'react';
import { usePhysio } from '../context/PhysioContext';
import { ExerciseId } from '../types/physio';
import { computeExercisePose } from '../utils/poseGeometry';

interface Props {
  exerciseId: ExerciseId;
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
  const { language } = usePhysio();
  const bn = language === 'bn';
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    let frameId: number;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const cycle = elapsed % 4;
      let p = 0;
      if (cycle < 1.5) {
        p = cycle / 1.5;
      } else if (cycle < 2.5) {
        p = 1;
      } else {
        p = 1 - (cycle - 2.5) / 1.5;
      }
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
      setProgress(eased);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [playing]);

  const currentAngle = Math.round(startAngle + (targetAngle - startAngle) * progress);
  const pose = computeExercisePose(exerciseId, currentAngle, startAngle, targetAngle);

  const phaseLabel =
    progress > 0.85
      ? bn
        ? 'লক্ষ্য অবস্থান (Target Hold)'
        : 'Target Hold'
      : progress > 0.15
      ? bn
        ? 'চলমান (Moving)'
        : 'Moving'
      : bn
      ? 'শুরুর অবস্থান (Start)'
      : 'Start Position';

  const primaryLandmark = pose.landmarks.find((l) => l.highlight) ?? pose.landmarks[1] ?? pose.landmarks[0];

  return (
    <div className="relative rounded-2xl bg-slate-900 p-4 text-white shadow-inner overflow-hidden border border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          {phaseLabel}
        </span>
        <span className="font-mono text-teal-300 font-semibold">
          Target: {targetAngle}° | Current: {currentAngle}°
        </span>
      </div>

      <svg viewBox="0 0 320 220" className="w-full h-52 select-none">
        <defs>
          <pattern id="demoGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="220" fill="url(#demoGrid)" rx="12" />

        {/* Floor line */}
        <line x1="25" y1="196" x2="295" y2="196" stroke="#334155" strokeWidth="2" />

        {/* Prop: Chair or Mat */}
        {pose.propType === 'mat' && (
          <rect x="45" y="172" width="235" height="10" rx="5" fill="#334155" />
        )}
        {pose.propType === 'chair-sit' && (
          <g stroke="#475569" strokeWidth="5" strokeLinecap="round" fill="none">
            <line x1="88" y1="68" x2="88" y2="132" />
            <line x1="88" y1="132" x2="170" y2="132" />
            <line x1="96" y1="132" x2="96" y2="195" />
            <line x1="162" y1="132" x2="162" y2="195" />
          </g>
        )}
        {pose.propType === 'chair-support' && (
          <g stroke="#475569" strokeWidth="4" strokeLinecap="round" fill="none">
            <line x1="215" y1="95" x2="215" y2="195" />
            <line x1="215" y1="132" x2="255" y2="132" />
            <line x1="255" y1="132" x2="255" y2="195" />
          </g>
        )}

        {/* Head */}
        <circle
          cx={pose.head.x}
          cy={pose.head.y}
          r="12"
          fill="#0f766e"
          stroke="#5eead4"
          strokeWidth="2"
        />

        {/* Skeleton Segments */}
        {pose.segments.map((seg, i) => (
          <line
            key={i}
            x1={seg.from.x}
            y1={seg.from.y}
            x2={seg.to.x}
            y2={seg.to.y}
            stroke={seg.color || '#2dd4bf'}
            strokeWidth={seg.width || 7}
            strokeLinecap="round"
          />
        ))}

        {/* Joint Landmarks */}
        {pose.landmarks.map(({ pt, label }) => (
          <g key={label}>
            <circle cx={pt.x} cy={pt.y} r="6.5" fill="#0f172a" stroke="#5eead4" strokeWidth="2.8" />
            <text
              x={pt.x}
              y={pt.y - 11}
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
        {primaryLandmark && (
          <g>
            <rect
              x={Math.min(266, Math.max(8, primaryLandmark.pt.x - 22))}
              y={Math.min(196, primaryLandmark.pt.y + 12)}
              width="44"
              height="18"
              rx="6"
              fill="rgba(15, 118, 110, 0.92)"
            />
            <text
              x={Math.min(288, Math.max(30, primaryLandmark.pt.x))}
              y={Math.min(208, primaryLandmark.pt.y + 24)}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
              fontWeight="700"
            >
              {currentAngle}°
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
