# FitRelay AI

A multilingual workout journal for the Sarvam Year-End Hackathon, Hit the Gym track.

## Day 1 · Preview a workout

Turn one typed Hindi, Hinglish or English workout entry into a draft with Sarvam 105B. Review the draft before trusting it. Missing or invalid numeric fields returned by the model trigger a clarification. The model can still misunderstand a number or unit.

Requires Node.js 22+ and a Sarvam API key. No package installation required.

1. Copy .env.example to .env and set SARVAM_API_KEY locally.
2. Run the preview with a fictional entry. Each preview sends the text to Sarvam and may use credits.

```sh
npm run preview -- "Bench press 60 kilo ke 3 sets, har set mein 10 reps"
```

Expected draft

```json
{"status":"confirm","exercise":"Bench press","sets":3,"reps":10,"weightKg":60}
```

Run offline checks with `npm test`. The tests use a simulated API response and local validation.

The CLI prints a preview only. It does not save workouts, record audio or give medical advice. Keep keys and personal records out of Git.

## Five-day plan

1. Parse one entry and check its fields.
2. Build a mobile confirmation screen and save only approved workouts.
3. Add Saaras voice input, Bulbul readback and a weekly summary calculated from saved logs.
4. Add evidence search with page citations and an insufficient-evidence outcome. Keep personal history separate from reference documents.
5. Test noisy speech and missing numbers, evaluate citations, deploy a limited demo and record the walkthrough.

## Project background

The author's earlier FitRelay v0.1 and The Relay prototypes informed the idea. The workout extractor and tests here were written fresh for this project. No prior workout records or research corpus are included.
