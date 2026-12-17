# CompetitorIQ — Cumulative Competitive & Financial Intelligence Agent

**Tagline:** *Don't Just Track Competitors. Understand Their Next Move.*

CompetitorIQ is a full-stack AI intelligence platform built for business partners to track six months of cumulative competitor moves, detect multi-month strategic patterns, forecast financial and business-sector impacts, and converse directly with **Aria**, a voice-enabled Humanoid AI Strategist.

## Problems Solved for Business Partners
- **Eliminates Snapshot Blindness**: Instead of isolated weekly checks, CompetitorIQ stores cumulative pricing, product launch, hiring, messaging, partnership, and financial events in persistent cloud memory.
- **Connects Cross-Month Causal Patterns**: Identifies sequences (e.g., entry price cut -> AI automation launch -> AI engineering hiring surge -> CFO ERP channel partnership) that signal upcoming margin or market-share shifts.
- **Financial & Sector Forecasting + SWOT**: Translates raw competitor moves into calibrated financial risk predictions, sector opportunities, and actionable partner counter-moves with cited historical evidence.
- **Humanoid Talking Interaction**: Lets partners speak or type directly to Aria (`gemini-3.5-transcribe` + `gemini-4-hydrogen` high thinking + `gemini-3.8-flash-lite-tts`), featuring a reactive humanoid interface synced to real neural voice playback.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide React
- **AI & Voice**: Express + `@google/genai` Interactions API (`gemini-4-hydrogen`, `google_search` grounding, `url_context`, `gemini-3.5-transcribe`, `gemini-3.8-flash-lite-tts`)
- **Workspace & Access**: Open Partner & Guest Sign-In (works across any domain) with persistent per-partner local workspace storage

## Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `GEMINI_API_KEY` following `.env.example`.
3. Run the development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build and run in production:
   ```bash
   npm run build
   npm start
   ```
