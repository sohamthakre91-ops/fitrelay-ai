# FitRelay AI

Voice workout journal and session planner for the Hit the Gym track. Built with Node 24, SQLite and browser JavaScript.

## Start on Windows

Merge the archive contents into the project root. Keep your .env, .git and data directory. Back up data/fitrelay.sqlite with the old server stopped. The existing logs table is reused and a memories table is created on startup. No npm install is required.

For a fresh checkout, copy .env.example to .env and set SARVAM_API_KEY privately. Keep keys and local data out of Git.

~~~powershell
npm.cmd test
npm.cmd start
~~~

Open http://127.0.0.1:3226 in Chrome or Edge. Sign in with your existing local profile or register. The service binds to loopback. Stop with Ctrl+C. Sessions end on restart or after 24 hours.

## Demo

1. Overview → Record. Say “Bench press 60 kilo ke 3 sets, har set mein 10 reps”. Stop within 25 seconds. Check text, choose Review, correct any number and select Listen before saving. You can type or use Manual entry.
2. Confirm and save. Weekly volume adds 1,800 kg. Days count distinct local dates Monday through Sunday. The clock starts a 90-second rest timer. Select it again to stop.
3. Memory → save “I prefer dumbbells over bodyweight exercises.” Preferences can be edited or forgotten. Only save details you are comfortable sending to Sarvam.
4. Autopilot → choose Push, 15 minutes, Bodyweight and Dumbbells. Generate an outline, inspect retrieved notes and listen. Disable Dumbbells and rerun. Only allowed options remain. Blocks include breaks and represent time budgets, not continuous exercise targets. Review suitability yourself. Log only what you actually did.
5. History → see six weeks of volume, search and edit entries or ask for a recap. The recap uses at most 20 recent entries. Check generated comments against your actual records.

## Sarvam connections

- Saaras v4 transcribes recorded audio in codemix mode.
- Sarvam 105B extracts workout drafts, ranks a filtered catalog of exercises and writes recaps on request.
- Sarvam Token Factory serves embeddinggemma-2. The local database stores notes and vectors. Autopilot retrieves the closest three by vector similarity when enabled. Similarity does not guarantee relevance.
- Bulbul v3 reads drafts in Hindi and reads session blocks and recaps in English.

Voice and AI actions transmit the corresponding audio, text or workout details to Sarvam and can consume credits. Manual entry and dashboard calculations stay local. Raw audio is not stored by this application. SQLite records are unencrypted. The planner uses a small catalog and soft preferences. It cannot assess injuries or medical needs. Use fictional data for demos.

Local prototype only. Hosted deployment, HTTPS, production account management, persistent hosting and per-user billing controls are outside this build. The author’s earlier FitRelay and The Relay projects informed the design.

## India edition

Open the language menu in Overview. Choose Auto for mixed speech or pick a spoken language. The second choice sets the main workout controls, coach language and voice. These settings persist per username in this browser.

Available options include Hindi, Marathi, Bengali, Gujarati, Punjabi, Tamil, Telugu, Kannada, Malayalam, Odia and English (India). Account screens, some instructions, exercise names and error messages remain in English. Native-language labels and pronunciation still need review by fluent speakers.

Try Marathi input and Hindi coaching. Choose Try example to insert a fictional workout or Record to use Saaras. Review the transcript before sending it to Sarvam 105B. Listen uses Bulbul in the chosen coach language. Autopilot explanations and History recaps are translated from English using Mayura v1 when a regional language is selected. This adds an API request. Expand Original to compare. If translation fails, the English result is retained.

In Recent lifts, select Repeat for a fresh draft dated today. Change reps to compare the volume against the most recent prior entry with the same exercise name. This compares single entries, including earlier entries on the same day, not whole sessions. The original stays intact. Check the numbers before confirming.
## Training Studio edition

Use Node 24. Stop the previous server and back up your local database before replacing the app files. Keep your existing .env and data folder. Run npm.cmd test and npm.cmd start. No package installation needed. Open http://127.0.0.1:3226 in Chrome or Edge.

### Motion intro

Sign out to see the new welcome screen. The default cover uses the existing still artwork with moving cards and a generated waveform. Use + Your clip to play a local video inside the card until you enter the app. This clip is not uploaded or added to your account. The pause button controls motion.

### Ask Relay

Studio → Ask Relay. Ask one question about a saved exercise, e.g. “Pichle 14 din mein bench press ke kitne sets kiye?” Stop recording, check the transcript and select Show chart. Saaras processes up to 16 seconds of audio. Sarvam 105B receives the question and up to 60 recent exercise names from this account. It selects an exercise, metric and period. Check the selected filters. The browser calculates results from saved logs. Manual filters need no API calls. The comparison uses two equal adjacent periods of 7, 14 or 30 calendar days including today in the latest period.

### AI Mirror beta

Studio → AI Mirror → Check local model. Choose squat or biceps curl and select Start camera, or Analyze a video to play a short local workout clip. Use a side view with one person. Keep the entire moving limb visible. Start standing with the tracked joint extended. The app estimates reps from a sustained bend and return. Poor framing, low frame rates, occlusion and movement differences can cause missed or extra counts. This is not safety or technique assessment. Review counts with + and − and confirm manually. Enter external weight in kg, or 0 for bodyweight. Camera and uploaded clip frames stay in the browser. No video storage or remote inference.

### Fitness Wrapped

Save at least one workout and open Studio → Wrapped. Pick a month, preview or create your 12-second story. Keep this tab active during recording. Download the 720 × 1280 muted video using the link after rendering. Export uses browser MediaRecorder and defaults to WebM where supported. Review the included month, workout stats and most logged exercise before sharing.

### Third-party files

Google MediaPipe Tasks Vision 0.10.22-rc.20250304 from the official @mediapipe/tasks-vision npm package. The unchanged ES bundle was renamed vision.mjs. Its WebAssembly support files are in public/wasm. See LICENSE-MediaPipe.txt for Apache 2.0 terms.
Pose Landmarker Lite float16 version 1 from https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
Model documentation at https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
