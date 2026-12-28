# FitRelay AI

**Bolo. Lift. Repeat.** A voice-first fitness habit app for the Sarvam Year-End Hackathon, Hit the Gym track.

[Source code](https://github.com/sohamthakre91-ops/fitrelay-ai) · [Local app](http://127.0.0.1:3226/) · [Hosting guide](DEPLOY.md) · [Voice checks](VOICE-TESTS.md)

The app runs locally. There is no verified public deployment yet.

## Start here

Use Node.js 24. In the project directory run the following commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Open [FitRelay](http://127.0.0.1:3226/) in Chrome or Edge. Keep the terminal running. Choose **Get started** to create a profile or **Sign in** for an existing account. Opening public/index.html or the screenshot gallery directly does not run the app.

For voice and AI, copy .env.example to .env **only if .env does not exist**, enter your Sarvam key locally and restart. The server reads the key. Never place it in client code or source control.

## A habit you can keep

- **Just 2 sets** opens a review form with two sets prefilled. Enter the actual movement, weight and reps. Only confirmed entries count. Use 0 kg for bodyweight. The counter includes all sets saved for today and updates after edits and deletions.
- **Welcome back** appears after at least seven calendar days since the last recorded workout. The ten-minute session offers two five-minute blocks with one suggested set each. Opening or finishing the timer never saves anything.
- **Weekly streak** counts consecutive weeks with at least three distinct training days. Weeks start Monday. The current week counts once the target is met. Until then, the previous streak stays visible. Dates follow the browser calendar.
- **Home and History** show the weekly goal, recent sets and weekly volume. Search, edit or remove entries. Volume is external kg × reps × sets, so bodyweight-only work can have zero volume.

## With and without Sarvam

| Action | Sarvam path | Manual path |
| --- | --- | --- |
| Log a set | Saaras v4 codemix with exercise keyterms, then Sarvam 105B tool routing or extraction | Manual entry and review |
| Check in | Prism suggests normal, light or rest after a local keyword check | Choose a pace directly |
| Remember a preference | EmbeddingGemma-2 matches notes for the planner | Save without AI stores a reference-only note |
| Plan | Sarvam 105B ranks available exercises using settings, relevant notes and a previous workout when available | Build without AI uses time, focus and equipment only |
| Ask Relay and recap | Speech or typed questions map to charts. Sarvam 105B can summarize entries | Choose filters in Studio or use Local recap in History |
| Guided sessions | Bulbul v4 Flash reads cues. Mayura translates supported readouts | Read the cue, use the timer and log sets yourself |
| Fitness Wrapped | Optional Sarvam narration | Preview or export a silent monthly video |
| AI Mirror | Runs a local MediaPipe model | Adjust the estimate manually or enter the set directly |

Manual mode still needs the running FitRelay server. It makes no Sarvam request for manual actions. Notes saved without AI are excluded from matching until edited and saved with AI. A light plan halves the requested minutes, rounded down to a minimum of five, and suggests one set per block. Rest skips planning. Review every draft before saving.

## Dubbed exercise video and weekly report

- **Autopilot > Exercise walkthrough > Air squat** plays a Hindi or Marathi video with selectable captions. The original clip uses FitRelay's own canvas illustration and synthetic English narration. Both MP4s and caption translations came from [Sarvam Content Studio Dubbing](https://docs.sarvam.ai/creative/api/dubbing/overview), using the Ishita preset with cloning disabled. SRT files were converted to WebVTT. Signed-in playback uses local assets and makes no paid requests. The written steps and separate Bulbul audio remain available. Other exercises have no dubbed video.
- **History > This week** automatically shows workout days, sets and volume from Monday through today in IST. The optional **Ask Weekly Analyst** button uses [Sarvam Managed Agents](https://docs.sarvam.ai/managed-agents/quickstart). Configure SARVAM_WEEKLY_AGENT_ID on the server with SARVAM_API_KEY and restart. Use an agent configured for habit summaries only. Each request sends dates and numeric totals to a fresh conversation, using two metered API requests. The agent is workspace-scoped. Review workspace access before production. No scheduled runs are enabled. Responses can be inaccurate. Local totals remain available if the agent fails.
- Verified locally with synthetic workout records, a real agent response, and playback of both dubbed clips in Edge at 360px. No verification of the hackathon's Cowork category or production hosting is implied.

## Talk to Coach

Home shows this optional button when all four server variables are set and quotas are enabled. Install dependencies with npm ci. Set SARVAM_VOICE_AGENT_KEY, SARVAM_VOICE_ORG_ID, SARVAM_VOICE_WORKSPACE_ID and SARVAM_VOICE_APP_ID in the local .env or private hosting variables. Use a configured Sarvam Voice Agent with no write tools and instructions to avoid medical advice. Keep the regular SARVAM_API_KEY for other products. Restart after configuration.

Start a conversation on localhost or HTTPS with microphone access. The host must forward WebSocket upgrades on /coach. FitRelay uses the [Voice Agents WebSocket interface](https://docs.sarvam.ai/voice-agents/deploy/deploy-with-code) through a server proxy. Each connection attempt requesting a signed URL uses one daily request slot. Sarvam bills voice time separately. Calls stop after two minutes at most.

Sarvam receives microphone audio and a greeting using the latest matching catalog exercise in the last 20 entries, including sets, reps and kg. No notes or raw exercise labels are sent. FitRelay does not store calls or write workouts from conversation. Review Sarvam recording and retention settings before use. The manual planner is available without a call. A local synthetic call verified history in the greeting and a spoken follow-up. No production call or physical microphone was tested.

## Workout journal and exercise audio

- **History → Voice note** uses [Sarvam Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) for a recording of up to 25 seconds. Each recording sends audio to Sarvam and appends an editable draft. Type instead if the microphone or service is unavailable. Review the text, then choose **Confirm & save**. Cancel discards the draft. FitRelay stores only confirmed text, separate from workouts and planner preferences. History displays the latest 30 notes per user.
- **Autopilot → Exercise walkthrough** has written steps for Air squat, Wall push-up and Hammer curl in Hindi and Marathi. Play uses the [Bulbul v4 Flash TTS API](https://docs.sarvam.ai/api-reference/text-to-speech/convert) with a fixed script. Replays reuse audio in page memory. The written steps work without a key.
- Both API actions require a signed-in user and share the existing per-user and global Sarvam request limits. SQLite creates the journal_notes table at startup. Keep the database on persistent storage.
- Local checks used synthetic speech with real Dictate and real Bulbul audio for Air squat in both languages. The 360px Edge check used a simulated microphone and replayed audio. Physical phones and production were not verified.

## Scan workout chart

Sign in and choose **Scan workout chart** on Home. Take or choose one JPEG or PNG (FitRelay limit 10 MiB, up to 40 workout rows). Include an unambiguous date and mark weights in kg. Crop out private details before uploading.

FitRelay sends the photo to [Sarvam Document AI Extract](https://docs.sarvam.ai/doc-ai/extract/configuration) in basic mode using the server key. FitRelay handles the image in memory without saving it to disk. Sarvam reports an [eight-day retention window](https://docs.sarvam.ai/doc-ai/api/document-intelligence/languages-formats-limits). One submitted job uses one daily request slot even if extraction fails. Status checks use no extra slots. The [published standard rate](https://docs.sarvam.ai/doc-ai/resources/pricing) is INR 1 per page before GST.

Compare every field with the original. Missing or invalid fields stay blank. Missing source metadata or confidence below 90% highlights a value for review. Even confident handwriting readings can be wrong. Edit or delete rows before **Confirm & save** adds new entries together. Closing discards the draft. Use **Enter manually** if the scan fails. Re-scanning an already saved chart can create duplicates.

## Verification and limits

- Node tests cover workout parsing, data isolation, persistence, readiness, limits, chart calculations, rep tracking logic and habit rules. Tests use temporary data and simulated provider responses.
- Browser checks used Edge, demo profiles and simulated audio/video. A previous real Prism call returned light for the Hinglish tiredness example. That does not verify a hosted integration or real multilingual speech quality.
- The interface supports English and ten Indian language choices. Some labels remain English. Voice availability depends on credentials, model access and microphone permissions. Camera and microphone generally require localhost or HTTPS.
- Mirror is experimental for squats and biceps curls. Rep estimates can be wrong. The exercise illustrations are simplified and only selected movements have animations. The app is not a medical assessment or form correction tool. Keyword screening can miss symptoms. Do not train through pain, injury, dizziness or chest discomfort. Check with a doctor.
- The SQLite database defaults to data/fitrelay.sqlite. It contains workout and account records and is not encrypted by the app. Sessions are held in memory and expire on restart. Keep backups private. Raw recordings are not written to SQLite. AI requests can send audio, text, exercise names, relevant notes and workout history to Sarvam. Camera analysis runs in the browser.
- The server limits provider requests per account and across the app. These count calls, not credits or currency. See [configuration and pricing](DEPLOY.md).

## Assets

- The splash image is embedded from [assets/athlete-preview.png](assets/athlete-preview.png) by [the bundling script](assets/bundle-athlete.mjs). The Home photo is [public/hero.png](public/hero.png). The original creator and redistribution permissions for these existing images could not be verified from the repository. Confirm rights or replace them before public release.
- [Anek](https://github.com/EkType/Anek) font data and the SIL Open Font License are embedded in public/index.html. The condensed titles use installed system fonts with fallbacks.
- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) supplies the local JavaScript and WebAssembly runtime. See [Apache license](LICENSE-MediaPipe.txt), [Pose Landmarker Lite model](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) and [model documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker).
- Exercise illustrations and the Wrapped animation are drawn by the app. Optional user clips stay in the browser.
