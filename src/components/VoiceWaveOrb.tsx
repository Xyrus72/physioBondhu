import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import {
  speakVoiceCue,
  stopBanglaSpeech,
  subscribeVoiceSpeaking,
} from '../utils/voiceEngine';

interface Props {
  promptText: string;
  language: 'bn' | 'en';
  muted?: boolean;
  size?: 'sm' | 'md';
  titleBn?: string;
  titleEn?: string;
  subtitleBn?: string;
  subtitleEn?: string;
  compact?: boolean;
  minimal?: boolean;
}

export const VoiceWaveOrb: React.FC<Props> = ({
  promptText,
  language,
  muted = false,
  size = 'md',
  titleBn = 'এআই ভয়েস অ্যাসিস্ট্যান্ট',
  titleEn = 'AI Voice Assistant',
  subtitleBn = 'শুনতে গোল বাটনে চাপ দিন',
  subtitleEn = 'Tap the orb to hear voice guidance',
  compact = false,
  minimal = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const speakingRef = useRef(false);

  useEffect(() => {
    return subscribeVoiceSpeaking((isSpk, txt) => {
      setSpeaking(isSpk);
      setSpokenText(txt);
      speakingRef.current = isSpk;
    });
  }, []);

  const dim = size === 'sm' ? 92 : 148;

  // High-DPI circular sine-wave animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = dim * dpr;
    canvas.height = dim * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;
    let smoothAmp = 0.2;

    const waves = [
      { lobes: 5, speed: 0.045, baseOffset: 4, ampScale: 1.0, color: 'rgba(13, 148, 136, 0.75)', width: 2.2 },
      { lobes: 7, speed: -0.035, baseOffset: 9, ampScale: 0.85, color: 'rgba(6, 182, 212, 0.55)', width: 1.8 },
      { lobes: 4, speed: 0.028, baseOffset: 14, ampScale: 0.7, color: 'rgba(16, 185, 129, 0.45)', width: 1.5 },
    ];

    const render = () => {
      const active = speakingRef.current;
      const targetAmp = active ? 1.0 : 0.22;
      smoothAmp += (targetAmp - smoothAmp) * 0.09;
      phase += active ? 0.075 : 0.025;

      ctx.clearRect(0, 0, dim, dim);
      const cx = dim / 2;
      const cy = dim / 2;
      const coreRadius = size === 'sm' ? 24 : 38;
      const maxWaveAmp = size === 'sm' ? 6.5 : 11;

      waves.forEach((w, idx) => {
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const ripple1 = Math.sin(w.lobes * theta + phase * (1 + idx * 0.35));
          const ripple2 = Math.cos((w.lobes - 2) * theta - phase * 1.4);
          const amp = (ripple1 * 0.65 + ripple2 * 0.35) * maxWaveAmp * w.ampScale * smoothAmp;
          const r = coreRadius + w.baseOffset + amp;
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.width;
        ctx.stroke();

        if (active && idx === 0) {
          ctx.fillStyle = 'rgba(20, 184, 166, 0.09)';
          ctx.fill();
        }
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [dim, size]);

  const handleToggleSpeak = () => {
    if (speaking) {
      stopBanglaSpeech();
    } else {
      speakVoiceCue(promptText, language, muted);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggleSpeak}
        className="relative flex items-center justify-center shrink-0 cursor-pointer group"
        style={{ width: dim, height: dim }}
        title={speaking ? 'Stop Voice' : 'Play AI Voice Guidance'}
      >
        <canvas
          ref={canvasRef}
          style={{ width: dim, height: dim }}
          className="pointer-events-none"
        />
        <span
          className={`absolute w-11 h-11 rounded-full flex items-center justify-center shadow-md transition ${
            speaking
              ? 'bg-teal-500 text-slate-950 scale-105'
              : 'bg-teal-700 group-hover:bg-teal-600 text-white'
          }`}
        >
          {speaking ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-5 h-5" />}
        </span>
      </button>
    );
  }

  if (minimal) {
    const innerSizeCls = size === 'sm' ? 'w-[52px] h-[52px]' : 'w-[74px] h-[74px]';
    const iconCls = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
    const stopCls = size === 'sm' ? 'w-3.5 h-3.5 fill-current' : 'w-5 h-5 fill-current';
    const textCls = size === 'sm' ? 'text-[8px]' : 'text-[10px]';

    return (
      <button
        type="button"
        onClick={handleToggleSpeak}
        className="relative flex items-center justify-center shrink-0 cursor-pointer group focus:outline-none rounded-full bg-white/80 backdrop-blur-md shadow-lg"
        style={{ width: dim, height: dim }}
        aria-label={language === 'bn' ? 'ভয়েস নির্দেশনা শুনুন' : 'Listen to AI Voice Guidance'}
      >
        <canvas
          ref={canvasRef}
          style={{ width: dim, height: dim }}
          className="pointer-events-none"
        />
        <span
          className={`absolute ${innerSizeCls} rounded-full flex flex-col items-center justify-center shadow-lg transition border-2 ${
            speaking
              ? 'bg-teal-500 text-slate-950 border-teal-200 scale-105'
              : 'bg-teal-700 group-hover:bg-teal-800 text-white border-teal-400/50 group-hover:scale-105'
          }`}
        >
          {speaking ? (
            <>
              <Square className={stopCls} />
              <span className={`${textCls} font-extrabold uppercase mt-0.5 font-bangla`}>
                {language === 'bn' ? 'থামান' : 'Stop'}
              </span>
            </>
          ) : (
            <>
              <Mic className={iconCls} />
              <span className={`${textCls} font-extrabold uppercase mt-0.5 font-bangla`}>
                {language === 'bn' ? 'শুনুন' : 'Speak'}
              </span>
            </>
          )}
        </span>
      </button>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white rounded-3xl p-4 sm:p-5 border border-teal-800/60 shadow-md flex flex-col sm:flex-row items-center gap-4">
      <button
        type="button"
        onClick={handleToggleSpeak}
        className="relative flex items-center justify-center shrink-0 cursor-pointer group"
        style={{ width: dim, height: dim }}
        aria-label={language === 'bn' ? 'ভয়েস নির্দেশনা শুনুন' : 'Listen to AI Voice Guidance'}
      >
        <canvas
          ref={canvasRef}
          style={{ width: dim, height: dim }}
          className="pointer-events-none"
        />
        <span
          className={`absolute w-[74px] h-[74px] rounded-full flex flex-col items-center justify-center shadow-lg transition border-2 ${
            speaking
              ? 'bg-teal-400 text-slate-950 border-white/80 scale-105'
              : 'bg-teal-600 group-hover:bg-teal-500 text-white border-teal-300/60'
          }`}
        >
          {speaking ? (
            <>
              <Square className="w-5 h-5 fill-current" />
              <span className="text-[9px] font-extrabold uppercase mt-0.5">
                {language === 'bn' ? 'থামান' : 'Stop'}
              </span>
            </>
          ) : (
            <>
              <Mic className="w-6 h-6" />
              <span className="text-[9px] font-extrabold uppercase mt-0.5">
                {language === 'bn' ? 'শুনুন' : 'Speak'}
              </span>
            </>
          )}
        </span>
      </button>

      <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
            <span
              className={`w-2 h-2 rounded-full ${
                speaking ? 'bg-emerald-400 animate-ping' : 'bg-teal-400'
              }`}
            />
            {speaking
              ? language === 'bn'
                ? 'এআই কথা বলছে...'
                : 'AI Speaking...'
              : language === 'bn'
              ? 'ভয়েস সহায়ক প্রস্তুত'
              : 'Voice Assistant Ready'}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white font-bangla">
          {language === 'bn' ? titleBn : titleEn}
        </h3>

        <p className="text-xs sm:text-sm text-teal-100/90 font-bangla leading-relaxed">
          {speaking && spokenText
            ? `“${spokenText}”`
            : language === 'bn'
            ? subtitleBn
            : subtitleEn}
        </p>
      </div>
    </div>
  );
};
