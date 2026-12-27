FitRelay AI

<div align="center">

### 🏋️ Bolo. Lift. Repeat.

![Track](https://img.shields.io/badge/Track-Hit%20the%20Gym-0A3D8F) ![Built with](https://img.shields.io/badge/Built%20with-Sarvam%20AI-1677D9) ![Status](https://img.shields.io/badge/Status-Local%20prototype-F2B705)

</div>

A voice-first workout journal and session planner for gym-goers in India. Say your set in Hinglish or another Indian language, check the numbers, and save.

Built for the Sarvam Year-End Hackathon, **Hit the Gym** track. This is a local prototype and is not deployed yet.

## How it works

```text
🎙️ Speak  →  👀 Review  →  💾 Save  →  🧠 Remember  →  📋 Plan
```

## ✨ Features

- **Voice logging:** speak, review the draft, correct it and confirm. Text and manual entry also work.
- **Fitness Memory:** save, edit or forget training preferences.
- **Autopilot:** plans by time, muscle group and equipment, with a "Why this plan?" explanation.
- **Guided session:** block timers, pause/resume and manual set logging.
- **Ask Relay:** ask about a saved exercise and see a chart.
- **Dashboard and history:** weekly goal, volume, search, edit and recaps.
- **Fitness Wrapped:** a vertical monthly recap video.
- **AI Mirror (beta):** on-device rep estimates for squats and biceps curls. Accuracy is not verified.
- **Languages:** 10 Indian languages and English. Some screens remain in English.

## 🔌 Sarvam integrations

| Product | What it does |
|---|---|
| Saaras v4 | Speech to text |
| [Sarvam Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) | Suggests normal, light or rest from an optional Home check-in |
| Sarvam 105B | Understands sets, ranks exercises, writes recaps |
| Bulbul v4 Flash | Speaks the coaching |
| Mayura v1 | Translation into Indian languages |
| Token Factory (EmbeddingGemma-2) | Embeddings for Fitness Memory |

## 🚀 Run locally

Needs Node.js 24 or newer. No package installation is required.

1. Copy `.env.example` to `.env` and set `SARVAM_API_KEY`. Never commit this file.
2. Run `npm test`, then `npm start` (`npm.cmd` in PowerShell).
3. Open http://127.0.0.1:3226 in Chrome or Edge and register.

## 🧪 Try it

On Home, type “aaj thoda thaka hoon, time bhi kam hai” or tap **Speak** and stop to review the Saaras transcript. **Suggest with Prism** sends the text to Sarvam. You can also choose a pace manually. FitRelay keeps the check-in in the open page only. Voice and Prism requests share the existing per-user limit.

**Normal** keeps the existing timed plan. **Light** halves the selected minutes, rounded down, and suggests one set per exercise. **Rest** skips planning and saves nothing. Use **Clear** to remove the check-in. The planner still needs Sarvam access.

This is a workout preference, not medical advice. A local keyword check blocks recognized symptoms before Prism. It can miss wording or transcription errors. Don’t train through pain, injury, dizziness or chest discomfort. Check with a doctor.

1. Record: "Bench press 60 kilo ke 3 sets, har set mein 10 reps". Review and save.
2. Memory: save "I prefer dumbbells".
3. Autopilot: build a 15-minute push plan and read "Why this plan?".
4. Studio: ask about your bench press volume, then open Wrapped.

## 🔒 Privacy and limits

- AI actions send the related audio, text or workout details to Sarvam and use credits.
- Raw recordings are not stored. The local SQLite database is not encrypted.
- Mirror video is processed in the browser.
- Plans do not assess injuries or medical needs. This is not form correction.
- Sessions reset when the server restarts. Hosting and per-user billing controls are not set up.

## 📦 Third-party files

Google MediaPipe Tasks Vision 0.10.22-rc.20250304 from the official @mediapipe/tasks-vision npm package. The unchanged ES bundle was renamed vision.mjs. Its WebAssembly support files are in public/wasm. See LICENSE-MediaPipe.txt for Apache 2.0 terms.
Pose Landmarker Lite float16 version 1 from https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
Model documentation at https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
