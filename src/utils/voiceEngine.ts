// Bangla & English Voice-First Guidance & Audio Feedback Engine
// Uses Web Speech API (bn-BD / en-US) with Web Audio chimes and live speaking-state subscribers.

let audioCtx: AudioContext | null = null;
let isSpeakingNow = false;
let currentSpokenText = '';
let fallbackTimer: number | null = null;

type SpeakingListener = (speaking: boolean, text: string) => void;
const listeners = new Set<SpeakingListener>();

function notifyListeners(speaking: boolean, text: string) {
  isSpeakingNow = speaking;
  currentSpokenText = text;
  listeners.forEach((fn) => fn(speaking, text));
}

export function subscribeVoiceSpeaking(listener: SpeakingListener): () => void {
  listeners.add(listener);
  listener(isSpeakingNow, currentSpokenText);
  return () => {
    listeners.delete(listener);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  return audioCtx;
}

export function playChime(type: 'rep' | 'warning' | 'safety' | 'complete', muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'rep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'complete') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.46);
    } else if (type === 'warning') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    } else if (type === 'safety') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.setValueAtTime(280, now + 0.15);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  } catch {
    // ignore audio restrictions
  }
}

export function speakVoiceCue(text: string, lang: 'bn' | 'en', muted: boolean) {
  if (muted) return;
  if (fallbackTimer) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }

  // Always animate the round sine wave briefly even if speechSynthesis voices aren't installed
  notifyListeners(true, text);
  const estimatedMs = Math.min(8000, Math.max(2200, text.length * 75));
  fallbackTimer = window.setTimeout(() => {
    notifyListeners(false, '');
  }, estimatedMs);

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    if (lang === 'bn') {
      const bnVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('bn-bd')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
      if (bnVoice) utterance.voice = bnVoice;
      utterance.lang = bnVoice?.lang || 'bn-BD';
    } else {
      const enVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (enVoice) utterance.voice = enVoice;
      utterance.lang = enVoice?.lang || 'en-US';
    }
    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      notifyListeners(false, '');
    };
    utterance.onerror = () => {
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      notifyListeners(false, '');
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speech synthesis error
  }
}

export function speakBanglaCue(textBn: string, muted: boolean) {
  speakVoiceCue(textBn, 'bn', muted);
}

export function stopBanglaSpeech() {
  if (fallbackTimer) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  notifyListeners(false, '');
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
