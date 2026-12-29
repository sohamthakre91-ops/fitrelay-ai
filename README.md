# FitRelay AI

**Bolo. Lift. Repeat.** · Sarvam Year-End Hackathon · **Hit the Gym**

[Open the live app](https://fitrelay-ai-production.up.railway.app/) · [Watch the demo video](https://drive.google.com/file/d/1j2NZ8JjF9UG9dW0ZWvaSJH_RRjJPXspC/view?usp=sharing)

## The problem and the solution

Typing every set interrupts a workout.<br>
By the end, sets and reps blur together.<br>
Speak in Hinglish, review your log and plan your next session from past lifts.

## Try it in 1 minute

1. [Open FitRelay](https://fitrelay-ai-production.up.railway.app/) and tap **Start training**.
2. Create a profile with a username of 2–28 characters (English letters, numbers, `_` or `-`) and a new, unique password of 8–128 characters. No email needed. Already registered? Tap **Sign in**.
3. Tap **Bolo, set log karo**, allow microphone access and say “Bench press 60 kilo, teen set, das reps”. Tap **Stop recording**.
4. Check **60 kg · 3 sets · 10 reps**. Correct anything that looks wrong, then tap **Save workout**.
5. No mic? Choose **Type → Manual entry** or **Manual** if voice is unavailable.
6. Open **Coach** for a plan, **History** for progress or **More** for other tools.

## How it works

```text
Speak → Check → Save → Plan → Keep the habit
```

## Features

### Coach

- **Autopilot** builds a session around your time, focus and equipment, with or without AI.
- **Fitness Memory** saves training preferences you can edit or remove.
- **Why this plan?** shows which preferences and past lift shaped the session, when available.
- **Daily check-in** suggests normal, light or rest. You choose the pace.
- **Talk to Coach** offers a two-minute voice conversation without saving workouts.
- **Guided sessions** time each exercise, play spoken cues and let you log sets.
- **Rest timer** counts down 90 seconds between sets.
- **Exercise walkthroughs** cover air squats, wall push-ups and hammer curls in ten Indian languages. Air squats include captioned video.

### Home and habits

- **Quick log** accepts voice, text or manual entry. Compare the last lift before saving.
- **Today’s session** starts a guided workout. **Recent sets** shows your last three entries.
- **Just 2 sets** opens a two-set draft. Only confirmed sets count.
- **Weekly streak** rewards three training days per week. An unfinished week keeps your streak.
- **Welcome back** offers ten light minutes after seven days away.
- **Languages** lets you choose speech input and coaching language separately.

### History

- **Workout history** lets you search, edit or delete entries and track weekly volume.
- **Workout journal** saves typed or dictated notes after review.
- **Weekly Analyst** summarizes this week’s training days, sets and volume on request.
- **Training recap** offers a local or AI summary you can read or hear.

### More

- **Scan workout chart** turns a photo into editable rows. Confirm before saving.
- **Ask Relay** charts weight volume, reps, sets or training days from a spoken or typed question.
- **AI Mirror** estimates squat and curl reps from a camera or video. Correct the count before logging.
- **Fitness Wrapped** previews and exports a monthly recap video with optional narration.

## Sarvam products

The developer tested each feature on the live app. The Air squat videos were generated in advance.

| Product | Role | Verification |
| --- | --- | --- |
| Saaras v4 | Transcribes mixed Hindi and English | Verified live |
| Sarvam 105B | Reads sets, routes questions and ranks exercises | Verified live |
| Voice Agents | Runs Talk to Coach | Verified live |
| Content Studio | Dubbed Hindi and Marathi Air squat videos | Verified live playback |
| Bulbul v4 Flash | Voices exercise cues and eight more Air squat videos | Verified live |
| Token Factory · EmbeddingGemma-2 | Matches saved preferences | Verified live |
| Prism | Suggests normal, light or rest | Verified live |
| Document AI | Reads workout charts | Verified live |
| Dictate | Drafts journal notes | Verified live |
| Managed Agents | Summarizes weekly totals | Verified live |
| Mayura | Translates selected readouts | Verified live |

## Run locally

With Node.js 24, run these commands and open [localhost](http://127.0.0.1:3226/).

```sh
npm ci
npm test
npm start
```

Manual logging works without keys. For AI, configure a private `.env` and restart.

- **AI** — `SARVAM_API_KEY`, `SARVAM_WEEKLY_AGENT_ID`
- **Voice Coach** — `SARVAM_VOICE_AGENT_KEY`, `SARVAM_VOICE_ORG_ID`, `SARVAM_VOICE_WORKSPACE_ID`, `SARVAM_VOICE_APP_ID`
- **Hosting** — `HOST`, `PORT`, `PUBLIC_ORIGIN`, `SQLITE_PATH`
- **Limits** — `SIGNUPS_PER_MINUTE`, `SARVAM_DAILY_USER_LIMIT`, `SARVAM_DAILY_TOTAL_LIMIT`

## Privacy, limits and credits

FitRelay stores accounts and workouts in SQLite. AI tools may send audio, photos, notes or workout history to Sarvam. Keep keys and the database private.

AI has daily limits. Some screens remain in English. Coach needs a stable connection. Check scanned numbers and camera counts before saving.

[Anek](https://github.com/EkType/Anek) uses the SIL Open Font License. [MediaPipe Tasks Vision](LICENSE-MediaPipe.txt) uses Apache 2.0 with [Pose Landmarker Lite](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). [ws](https://github.com/websockets/ws/blob/8.23.4/LICENSE) uses MIT. FitRelay draws the exercise illustrations. Landing artwork is AI-generated. [Home photo](public/hero.png) source and redistribution rights remain unverified.
