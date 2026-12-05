# PhysioBondhu (ফিজিওবন্ধু) — Frontend

> **A Bangla-First, Confidence-Aware, Therapist-Controlled Home Rehabilitation Frontend**

PhysioBondhu is a 100% client-side React + TypeScript + Tailwind CSS web application designed to help patients in Bangladesh perform physiotherapist-prescribed rehabilitation exercises at home while giving physiotherapists visibility into adherence, safety events, and camera reliability.

---

## Key Features

### 1. Role-Isolated Portal & Bilingual UI (`বাংলা / EN`)
- **Separate Patient & Therapist Access:** Users enter through the **Auth Portal** (`AuthPortal.tsx`) with no direct cross-panel jumping between Patient and Therapist views.
- **Instant Language Toggle:** Persistent **বাংলা ↔ EN** switcher in the top bar and portal across both panels.
- **100% Frontend / Zero Backend:** All state, plans, sessions, safety reports, and technical logs persist locally in `localStorage` with reset and data-deletion controls.

### 2. Patient & Caregiver Panel
- **Assigned Exercise Plan:** Displays therapist-approved exercises with prescribed reps, sets, weekly frequency, target angles, and precautions.
- **11 Supported Exercises with Animated Biomechanical Demos:**
  1. **Sit-to-Stand** (`Side` • `Easy`)
  2. **Seated Knee Extension** (`Side` • `Easy`)
  3. **Standing Knee Bend** (`Side` • `Easy`)
  4. **Shoulder Side Raise** (`Front` • `Easy`)
  5. **Shoulder Forward Raise** (`Side` • `Easy`)
  6. **Elbow Bend** (`Side` • `Easy`)
  7. **Standing Side Leg Raise** (`Front` • `Medium`)
  8. **Mini Squat** (`Side` • `Medium`)
  9. **Marching in Place** (`Front or angled` • `Medium`)
  10. **Straight Leg Raise (Lying)** (`Side` • `Medium to hard`)
  11. **Bridge (Lying)** (`Side` • `Medium to hard`)
- **Live AI Rehab Session (`LivePoseSession.tsx`):**
  - **Safety State Machine:** `READY` → `CAMERA CHECK` → `MONITORING` → `PAUSED` → `STOPPED / SAFETY EVENT` → `SESSION COMPLETE`.
  - **Pre-Session Comfort Check-In:** 0–10 pain check before starting; severe pain (`≥ 7`) blocks exercise start and advises resting.
  - **Smart Camera Positioning:** Verifies landmark visibility, distance, orientation, and lighting before monitoring begins.
  - **Dual Mode:** Live Webcam (`getUserMedia` + `@mediapipe/tasks-vision` Pose Landmarker) **and** an Interactive AI Pose Simulator for testing without a camera.
  - **Confidence-Aware AI:** High confidence (`≥ 80%`) counts reps and plays cues; Medium confidence (`50%–79%`) pauses counting and requests camera adjustment; Low confidence (`< 50%`) pauses analysis with no corrective coaching.
  - **Bangla Voice-First Guidance & Round Sine-Wave Orb (`VoiceWaveOrb.tsx`):** Web Speech API (`bn-BD` / `en-US`) + Web Audio chimes paired with a circular sine-wave voice assistant orb.
  - **Instant Pain / Discomfort Stop:** Red safety-stop button halts coaching, records consent-based discomfort reports, and places a Safety Hold until therapist review.
- **Caregiver Assist Mode:** Interactive 3-step room/chair/lighting setup checklist with Bangla voice read-aloud.
- **Patient Assistant Chatbot (`PatientChatbot.tsx`):** Offline, non-diagnostic Bangla/English Q&A drawer with quick-tap prompts and safety guardrails.
- **Session History & WhatsApp Summary:** Tracks participation metrics and provides a 1-click formatted summary copy for sharing with a therapist.
- **Privacy & Consent Controls:** On-device processing notice, consent toggle, and 1-click session data deletion.

### 3. Physiotherapist Dashboard (9 Sections)
1. **Overview:** KPI cards, flagged patients snapshot, and recent home sessions.
2. **Patient Management:** Searchable patient directory and new patient registration.
3. **Exercise Management:** Inspect all 11 animated demonstrations, camera views, measured metrics, required landmarks, and edit **Movement Template Parameters** (start/target angles, tolerance, hold duration, confidence thresholds).
4. **Rehabilitation Plan Builder:** Customize assigned exercises, reps, sets, frequency, target angles, and Bangla/English notes per patient.
5. **Session History:** Filterable log (`completed`, `partial`, `missed`, `stopped_safety`) with therapist review tracking.
6. **Patient Safety Reports:** Triage pain/discomfort reports, schedule follow-ups, or clear Safety Holds.
7. **Technical Monitoring:** Logs of low-confidence pauses, lighting issues, and camera-distance alerts.
8. **Follow-up Prioritization:** Rule-based priority queue highlighting patients needing human follow-up.
9. **Printable QR Exercise Cards (`PrintableQrCard.tsx`):** Generates clinic-ready handouts with scannable QR codes (`qrcode.react`) that deep-link patients directly to their assigned plan or exercise (`#/patient?pid=...&ex=...`).

---

## Tech Stack
- **Framework:** React 19 + TypeScript + Vite 6
- **Styling:** Tailwind CSS v4 (`Hind Siliguri` + `Plus Jakarta Sans`)
- **Icons & QR:** `lucide-react`, `qrcode.react`
- **On-Device Pose & Voice:** `@mediapipe/tasks-vision`, Web Speech API, Web Audio API

---

## Tools, APIs & AI Disclosure

### AI Tools and Assistance
- **AI Coding Assistant:** Antigravity (used during development to scaffold and iterate on the React/TypeScript frontend components, UI layouts, and documentation).
- *[Team Confirmation Placeholder: Add or confirm any other AI tools used by the team during ideation, design, or testing.]*
- All AI-generated code and suggestions were reviewed, tested, and integrated by the development team.

### External APIs
No external third-party APIs are currently integrated.

*(Note: When Live Camera mode is active, `@mediapipe/tasks-vision` fetches static WASM and `pose_landmarker_lite.task` model files from public CDNs (`cdn.jsdelivr.net` and `storage.googleapis.com`), and `index.html` loads fonts from Google Fonts. Browser-native APIs such as `getUserMedia`, Web Speech API, Web Audio API, and `localStorage` are client-side browser capabilities rather than third-party services.)*

### Open-Source Libraries and Tools
- **Frontend & UI:** `react`, `react-dom`, `lucide-react`, `qrcode.react`
- **On-Device Vision:** `@mediapipe/tasks-vision`
- **Build & Tooling:** `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `@types/react`, `@types/react-dom`

See `package.json` for the complete dependency list and their respective licenses.

### AI-Generated Media
No AI-generated images, videos, or pre-recorded audio files are included in this repository. Exercise demonstrations are rendered programmatically as SVG animations (`ExerciseDemoSvg.tsx`), voice cues use the browser's Web Speech API, and feedback chimes are synthesized via the Web Audio API.

### License
No `LICENSE` file is currently present in this repository (and `package.json` is marked `"private": true` without a `"license"` field). An open-source license needs to be selected and added by the team.

---

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
