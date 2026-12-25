# FitRelay AI

**Life changes. Your workout should too.**

Sarvam Year-End Hackathon · Hit the Gym · Day 1 prototype

A bench is occupied, you have 20 minutes left and the original plan no longer fits. FitRelay aims to remember what worked for you and help you adjust the session in your own language.

## Try the workout parser

The working CLI uses Sarvam 105B to turn one typed Hindi, Hinglish or English exercise into a draft. It checks for an exercise name, positive whole sets and reps, and an explicit weight in kilograms. It prints a clarification when the model marks a field as missing or returns an invalid value.

Use Node.js 22 or later. No dependencies to install. From PowerShell, run the offline tests first.

~~~powershell
npm.cmd test
~~~

For live previews, create .env from .env.example only if it is missing. Set SARVAM_API_KEY in .env using [Sarvam Indus](https://indus.sarvam.ai/key-management). Each preview sends the entry to Sarvam and may consume credits. Use fictional data.

~~~powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run preview -- "Bench press 60 kilo ke 3 sets, har set mein 10 reps"
npm.cmd run preview -- "Bench press 60 kilo ke 3 sets"
~~~

The first example should produce a draft for review.

~~~json
{"status":"confirm","exercise":"Bench press","sets":3,"reps":10,"weightKg":60}
~~~

The second leaves out reps.

~~~json
{"status":"clarify","missing":["reps"]}
~~~

Review every draft. A model can still misread a number or invent a value. The CLI supports a single exercise with uniform reps. It does not record audio, persist entries or provide medical advice.

## Planned experience

- **Voice Gym Buddy** will use Saaras to transcribe a spoken entry and Bulbul to read it back before saving.
- **Fitness Memory** will retrieve user-approved notes such as equipment preferences with Sarvam embeddings. Users will be able to inspect, edit and delete notes. Workout totals will come from database queries.
- **Gym Autopilot** will filter a curated exercise list by available equipment and time, then explain proposed changes using relevant preferences. The user approves changes.
- **Friction report** will count self-reported reasons for missed sessions and link back to the entries behind each count.

## Architecture

Today the typed entry goes through Sarvam 105B, local validation and a terminal preview. The planned application extends that flow.

~~~mermaid
flowchart LR
  Voice --> Saaras --> Parser[Sarvam 105B]
  Text --> Parser
  Parser --> Review[Validate and confirm]
  Review --> Logs[(Workout logs)]
  Notes[Approved notes] --> Embeddings --> Memory[(Personal memory)]
  Logs --> Summary[Progress and friction report]
  Memory --> Planner[Gym Autopilot]
  Constraints[Time and equipment] --> Planner
  Planner --> Proposal[Review proposed changes]
  Proposal --> Bulbul
~~~

## Five-day build plan

| Day | Milestone | Check |
| --- | --- | --- |
| 1 | Typed workout preview | Detect missing reps in a Hinglish entry |
| 2 | Dashboard and private workout storage | Confirm, edit and reload a workout |
| 3 | Voice and personal memory | Retrieve a preference and verify deletion |
| 4 | Autopilot and friction report | Adapt a session to 20 minutes without an occupied bench |
| 5 | Testing, deployment and walkthrough | Run the full demo with a fresh account |

Camera rep counting is a stretch goal. The author's earlier FitRelay v0.1 and The Relay projects inspired the design. This parser and its tests were written for the hackathon.
