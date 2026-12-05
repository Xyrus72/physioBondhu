import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { usePhysio } from '../context/PhysioContext';
import { speakVoiceCue } from '../utils/voiceEngine';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  textBn: string;
  textEn?: string;
  isSafety?: boolean;
  timestamp: string;
}

const QUICK_PROMPTS = [
  {
    id: 'today',
    labelBn: 'আমার আজকের ব্যায়াম কী কী?',
    labelEn: 'My exercises today?',
  },
  {
    id: 'pain',
    labelBn: 'ব্যায়াম করার সময় ব্যথা হলে কী করব?',
    labelEn: 'What if I feel pain?',
  },
  {
    id: 'camera',
    labelBn: 'ফোনের ক্যামেরা কীভাবে রাখব?',
    labelEn: 'How to place phone camera?',
  },
  {
    id: 'privacy',
    labelBn: 'আমার ক্যামেরার ভিডিও কি সেভ হয়?',
    labelEn: 'Is my video saved?',
  },
  {
    id: 'progress',
    labelBn: 'আমার সেশন ইতিহাস কেমন?',
    labelEn: 'My session progress?',
  },
];

export const PatientChatbot: React.FC = () => {
  const { activePatient, templates, sessions, language } = usePhysio();
  const bn = language === 'bn';

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      textBn: `হ্যালো ${activePatient.nameBn}! আমি ফিজিওবন্ধু সহায়ক। আপনার নির্ধারিত ব্যায়াম, ক্যামেরা সেটআপ বা নিরাপত্তা নিয়ম সম্পর্কে প্রশ্ন করতে পারেন। (আমি চিকিৎসা পরামর্শ বা ডায়াগনোসিস দিই না।)`,
      textEn: `Hello ${activePatient.name}! I am the PhysioBondhu assistant. Ask me about your assigned exercises, camera setup, or safety rules. (I do not diagnose or prescribe.)`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Reset greeting when switching demo patients
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${activePatient.id}`,
        sender: 'bot',
        textBn: `হ্যালো ${activePatient.nameBn}! আমি ফিজিওবন্ধু সহায়ক। আপনার আজকের ব্যায়াম, ক্যামেরা সেটআপ বা নিরাপত্তা নিয়ম নিয়ে যেকোনো প্রশ্ন করুন।`,
        textEn: `Hello ${activePatient.name}! Ask me about your assigned exercises, camera setup, or safety rules.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [activePatient.id, activePatient.name, activePatient.nameBn]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const buildReply = (rawQuery: string): Omit<ChatMessage, 'id' | 'sender' | 'timestamp'> => {
    const q = rawQuery.toLowerCase();

    // 1. Safety / Pain / Discomfort guard (highest priority)
    if (
      q.includes('ব্যথা') ||
      q.includes('কষ্ট') ||
      q.includes('অস্বস্তি') ||
      q.includes('pain') ||
      q.includes('hurt') ||
      q.includes('ache') ||
      q.includes('swell') ||
      q.includes('ফুলে') ||
      q.includes('betha')
    ) {
      return {
        isSafety: true,
        textBn: `যদি হাঁটু বা পায়ে ব্যথা বা অস্বস্তি হয়, দয়া করে এখনই ব্যায়াম থামিয়ে দিন। জোর করে চালিয়ে যাবেন না। সেশন স্ক্রিনের লাল "ব্যথা বা অস্বস্তি হচ্ছে — এখনই থামান" বাটনে চাপ দিন এবং আপনার ফিজিওথেরাপিস্ট ${activePatient.assignedTherapistName}-এর সাথে যোগাযোগ করুন।`,
        textEn: `If you feel pain or discomfort, STOP exercising immediately—do not push through pain. Tap the red "Stop / Report Pain" button and contact ${activePatient.assignedTherapistName}.`,
      };
    }

    // 2. Plan change / Prescription / Diagnosis boundary
    if (
      q.includes('বাড়াতে') ||
      q.includes('পরিবর্তন') ||
      q.includes('change') ||
      q.includes('increase') ||
      q.includes('diagnos') ||
      q.includes('cure') ||
      q.includes('medicine') ||
      q.includes('ওষুধ')
    ) {
      return {
        textBn: `আপনার ব্যায়ামের পরিকল্পনা, রেপ সংখ্যা বা লক্ষ্য কোণ শুধুমাত্র আপনার ফিজিওথেরাপিস্ট (${activePatient.assignedTherapistName}) পরিবর্তন করতে পারেন। ফিজিওবন্ধু কোনো রোগ নির্ণয় বা চিকিৎসা পরিবর্তন করে না।`,
        textEn: `Only your physiotherapist (${activePatient.assignedTherapistName}) can modify reps, targets, or treatment plans. PhysioBondhu never diagnoses or alters plans independently.`,
      };
    }

    // 3. Today's exercises / plan
    if (
      q.includes('আজকের') ||
      q.includes('ব্যায়াম') ||
      q.includes('কী কী') ||
      q.includes('exercise') ||
      q.includes('plan') ||
      q.includes('today') ||
      q.includes('rep')
    ) {
      if (activePatient.safetyHoldActive) {
        return {
          isSafety: true,
          textBn: `এই মুহূর্তে আপনার অ্যাকাউন্টে সেফটি হোল্ড (Safety Hold) চালু আছে। আপনার থেরাপিস্ট (${activePatient.assignedTherapistName}) পূর্বের ব্যথার রিপোর্ট পর্যালোচনা না করা পর্যন্ত নতুন ব্যায়াম শুরু করা যাবে না।`,
          textEn: `Your exercises are currently paused under a Safety Hold awaiting review by ${activePatient.assignedTherapistName}.`,
        };
      }
      const assigned = activePatient.plan.filter((p) => p.enabled);
      const listBn = assigned
        .map((item, i) => {
          const tpl = templates.find((t) => t.id === item.templateId);
          return `${i + 1}. ${tpl?.nameBn ?? item.templateId} (${item.prescribedReps} রেপস × ${item.prescribedSets} সেট)`;
        })
        .join(' • ');
      const listEn = assigned
        .map((item, i) => {
          const tpl = templates.find((t) => t.id === item.templateId);
          return `${i + 1}. ${tpl?.nameEn ?? item.templateId} (${item.prescribedReps} reps × ${item.prescribedSets} sets)`;
        })
        .join(' • ');
      return {
        textBn: `আপনার অনুমোদিত ব্যায়ামসমূহ (${assigned.length}টি): ${listBn}। প্রতিটি ব্যায়ামের আগে ডেমো দেখে নিন।`,
        textEn: `Your approved exercises (${assigned.length}): ${listEn}. Review the demo before starting.`,
      };
    }

    // 4. Camera setup & positioning
    if (
      q.includes('ক্যামেরা') ||
      q.includes('ফোন') ||
      q.includes('camera') ||
      q.includes('phone') ||
      q.includes('light') ||
      q.includes('আলো') ||
      q.includes('detect')
    ) {
      return {
        textBn: `ফোনটি আপনার পাশ থেকে ৪–৫ ফুট দূরে স্থিরভাবে রাখুন যেন কোমর, হাঁটু এবং গোড়ালি স্পষ্ট দেখা যায়। ঘরে পর্যাপ্ত আলো রাখুন। যদি AI কনফিডেন্স কম থাকে, অ্যাপ নিজে থেকেই বিশ্লেষণ থামিয়ে আপনাকে জানাবে।`,
        textEn: `Place your phone 4–5 feet away from your side profile so Hip, Knee, and Ankle are clearly visible in good lighting. Analysis pauses automatically if detection is unreliable.`,
      };
    }

    // 5. Privacy / Video storage
    if (
      q.includes('ভিডিও') ||
      q.includes('সেভ') ||
      q.includes('গোপনীয়') ||
      q.includes('privacy') ||
      q.includes('video') ||
      q.includes('save') ||
      q.includes('data')
    ) {
      return {
        textBn: `না, আপনার ক্যামেরার কোনো ভিডিও সংরক্ষণ বা সার্ভারে পাঠানো হয় না। সমস্ত পোজ ডিটেকশন আপনার ফোনের ভেতরেই হয়—শুধুমাত্র রেপ সংখ্যা, সময় ও নিরাপত্তা তথ্য থেরাপিস্টের জন্য সেভ হয়।`,
        textEn: `No raw video is ever uploaded or stored. Pose estimation runs locally on-device, and only rep counts, duration, and safety logs are saved.`,
      };
    }

    // 6. Progress / History
    if (
      q.includes('ইতিহাস') ||
      q.includes('অগ্রগতি') ||
      q.includes('history') ||
      q.includes('progress') ||
      q.includes('session') ||
      q.includes('সেশন')
    ) {
      const mySessions = sessions.filter((s) => s.patientId === activePatient.id);
      const completed = mySessions.filter((s) => s.status === 'completed').length;
      const totalReps = mySessions.reduce((sum, s) => sum + s.completedReps, 0);
      return {
        textBn: `আপনি এখন পর্যন্ত ${completed}টি সেশন সম্পূর্ণ করেছেন এবং মোট ${totalReps}টি রেপস রেকর্ড হয়েছে। মনে রাখবেন, এটি কেবল ব্যায়ামে অংশগ্রহণের তথ্য—চূড়ান্ত সুস্থতা আপনার থেরাপিস্ট নির্ধারণ করবেন।`,
        textEn: `You have ${completed} completed sessions and ${totalReps} total recorded reps. Note: this tracks participation, not clinical recovery.`,
      };
    }

    // 7. Caregiver help
    if (
      q.includes('কেয়ারগিভার') ||
      q.includes('সহায়ক') ||
      q.includes('caregiver') ||
      q.includes('family') ||
      q.includes('help')
    ) {
      return {
        textBn: `উপরের "সহায়ক মোড" চালু করলে কেয়ারগিভারের জন্য সহজ নির্দেশনা দেখাবে। কেয়ারগিভার রোগীকে বসতে, ফোনটি ঠিক দূরত্বে রাখতে এবং ব্যথা হলে লাল স্টপ বাটনে চাপ দিতে সাহায্য করতে পারেন।`,
        textEn: `Toggle "Caregiver Mode" at the top for helper guidance on seating, phone positioning, and safety stop support.`,
      };
    }

    // 8. Specific exercise inquiry
    if (q.includes('knee extension') || q.includes('সোজা করা')) {
      const tpl = templates.find((t) => t.id === 'seated-knee-extension');
      if (tpl) {
        return {
          textBn: `${tpl.nameBn}: ${tpl.stepsBn.join(' ')} সতর্কতা: ${tpl.precautionsBn[0]}`,
          textEn: `${tpl.nameEn}: ${tpl.stepsEn.join(' ')}`,
        };
      }
    }

    // Default helpful response
    return {
      textBn: `আমি আপনার আজকের ব্যায়াম, ক্যামেরা সেটআপ, গোপনীয়তা বা ব্যথা হলে করণীয় সম্পর্কে সাহায্য করতে পারি। নিচের যেকোনো দ্রুত প্রশ্ন বেছে নিন অথবা আপনার প্রশ্ন লিখুন।`,
      textEn: `I can help with your assigned exercises, camera positioning, privacy, session history, or safety steps. Try one of the quick questions below!`,
    };
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      textBn: trimmed,
      timestamp: time,
    };

    const replyData = buildReply(trimmed);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      ...replyData,
      timestamp: time,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <>
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-teal-700 hover:bg-teal-800 text-white shadow-xl border border-teal-500/40 cursor-pointer transition transform hover:scale-[1.02]"
          aria-label="Open PhysioBondhu Patient Chatbot"
        >
          <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="font-bangla font-bold text-xs sm:text-sm">
            {bn ? 'প্রশ্ন করুন' : 'Ask Bondhu'}
          </span>
        </button>
      )}

      {/* Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 w-[calc(100vw-1.5rem)] sm:w-[400px] max-h-[78dvh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-teal-800 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-600/80 flex items-center justify-center">
                <Bot className="w-5 h-5 text-teal-100" />
              </div>
              <div>
                <h3 className="font-bold text-sm font-bangla flex items-center gap-1.5">
                  {bn ? 'ফিজিওবন্ধু সহায়ক চ্যাট' : 'PhysioBondhu Assistant'}
                  <Sparkles className="w-3.5 h-3.5 text-teal-300" />
                </h3>
                <p className="text-[11px] text-teal-200">
                  {bn
                    ? 'অফলাইন সহায়ক • রোগ নির্ণয় করে না'
                    : 'Offline Patient Assistant • Non-diagnostic'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl hover:bg-teal-700 text-teal-100 cursor-pointer"
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 max-h-[380px]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isSafety ? 'bg-red-100 text-red-700' : 'bg-teal-100 text-teal-700'
                    }`}
                  >
                    {msg.isSafety ? <ShieldAlert className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-teal-700 text-white rounded-br-sm'
                      : msg.isSafety
                      ? 'bg-red-50 border border-red-200 text-red-950 rounded-bl-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  <p className="font-bangla text-[13px] leading-relaxed">
                    {msg.sender === 'user'
                      ? msg.textBn
                      : bn
                      ? msg.textBn
                      : msg.textEn || msg.textBn}
                  </p>
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[10px] opacity-60">{msg.timestamp}</span>
                    {msg.sender === 'bot' && (
                      <button
                        onClick={() =>
                          speakVoiceCue(
                            bn ? msg.textBn : msg.textEn || msg.textBn,
                            language,
                            false
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 hover:underline cursor-pointer"
                        title="Listen"
                      >
                        <Volume2 className="w-3 h-3" /> {bn ? 'শুনুন' : 'Listen'}
                      </button>
                    )}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Question Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.id}
                onClick={() => sendMessage(bn ? qp.labelBn : qp.labelEn)}
                className="shrink-0 px-2.5 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bangla font-semibold cursor-pointer transition"
              >
                {bn ? qp.labelBn : qp.labelEn}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                bn ? 'বাংলা বা ইংরেজিতে প্রশ্ন লিখুন...' : 'Ask a question in English or Bangla...'
              }
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bangla focus:outline-none focus:border-teal-600"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white cursor-pointer transition"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
