# PROJECT BUILD BRIEF: CompetitorIQ

Save this brief as `AGENTS.md` in the project root and follow it throughout. It replaces any earlier brief or plan.

Act as a senior full-stack engineer, AI agent architect, UI/UX designer and patient mentor. I am a beginner in some of these technologies.

## 1. Project
- Event: Hack with Hyderabad 4.0. Problem: Competitive Intelligence Agent (Product & Strategy).
- Name: CompetitorIQ, AI-Powered Competitive Intelligence Platform.
- Tagline: "Don't Just Track Competitors. Understand Their Next Move."
- Goal: a working full-stack AI agent that collects public competitor information, remembers historical activity with Hindsight, finds strategic patterns, detects threats and opportunities, and gives evidence-backed recommendations.
- Not a static dashboard and not an ordinary chatbot.

## 2. Stack (mandatory)
React + Vite, Tailwind CSS, Lucide React, Recharts | Python 3.12 + FastAPI, Pydantic, HTTPX | Groq official Python SDK | Hindsight Cloud | Supabase PostgreSQL | Git + GitHub.
- Band AI Desktop is mandatory, used only as our coding-agent collaboration environment. It is NOT a runtime part of the app.
- Do not add Neo4j, LangChain, another vector database or SQLite without a demonstrated need.
- Target: Windows 11. Use `uv venv --python 3.12`; do not use Python 3.14. Install Node.js LTS if missing.

## 3. Verify before coding
Read the current official docs: https://hindsight.vectorize.io/ , Groq and Supabase. Never invent SDK methods, endpoints or parameters. Check installed package signatures.

Groq facts (checked 17 Dec 2026):
- `groq/compound`, `groq/compound-mini` and `llama-3.3-70b-versatile` are retired. Never use them.
- Default `GROQ_MODEL=openai/gpt-oss-120b`.
- Web research: that model with `tools=[{"type":"browser_search"}]`.
- Browser search does not work with structured outputs. First search and collect findings with URLs and dates; then make a second call without tools to produce JSON, validate with Pydantic, retry once.
- Handle rate limits with backoff; research one competitor at a time.

## 4. Modules (all required)
1. **Competitor management:** add, edit, delete; name, website, industry, products; profiles.
2. **Intelligence collection:** announcements, product updates, pricing, hiring, partnerships, marketing. Manual URL submission (fetch with HTTPX, extract with Groq) and automated research. Store source URL, publication date, retrieval time. Deduplicate. Never fabricate. Flag contradictions and unverified items.
3. **Hindsight memory:** real retain, recall, reflect in `app/services/hindsight_service.py`; one bank per competitor; works across sessions and restarts; log every operation for the Memory Center.
4. **Pattern detection:** repeated actions, positioning changes, links between hiring, pricing and launches, past vs present.
5. **Threats:** severity, confidence, explanation, evidence, suggested response.
6. **Opportunities:** product gaps and market openings compared with our company profile, with evidence.
7. **Recommendations:** action, priority, rationale, evidence, confidence.
8. **AI chat:** natural-language and competitor-specific questions, conversation history, Hindsight recall before answering, evidence links.
9. **Reports:** executive summary, comparison, insights, threats and opportunities; view in app and export PDF (server side).

## 5. Agent
A central orchestrator with three parts:
- **Research Agent:** collects and verifies information.
- **Memory Agent:** retain, recall, reflect.
- **Strategy Agent:** analyzes history and recommends.

Use Groq function calling where supported. ALWAYS recall historical memory before strategic analysis. Separate **facts**, **interpretations** and **forecasts**. Forecasts are possibilities with evidence and confidence, never certainties. Every insight cites event IDs. If evidence is weak, say "Not enough data".

## 6. Backend
Structure: `backend/app/{main.py, config.py, database.py, models/, schemas/, routes/, services/, agents/}`, `backend/tests/`, `requirements.txt`.
REST endpoints for: competitor CRUD, research and manual URL, events (search and filters), memory retain/recall/reflect and activity log, analysis, threats, opportunities, recommendations, chat and history, reports and PDF, settings, demo seed, health.
Thin routes, logic in services, clear error messages, timeouts, unavailable-source and duplicate handling.

## 7. Database (Supabase)
Tables: users, competitors, products, intelligence_events, strategic_insights, threats, opportunities, recommendations, reports, chat_messages, memory_operations. Foreign keys and timestamps. Keep source URLs and evidence links.
Write `docs/schema.sql` and tell me exactly how to run it in the Supabase SQL editor. Only the backend talks to Supabase, using the secret key; enable row level security. No login screen: one demo user.
The database is for records. Hindsight is the AI memory and must not be replaced by database queries.

## 8. Frontend
Structure: `frontend/src/{components, pages, layouts, services, hooks, context}`.

Design: professional SaaS, white background, navy sidebar, blue primary accent, soft pastel analytics cards, subtle shadows, rounded cards, clean typography, clear hierarchy, responsive. It should look designed by a person: plain labels, consistent spacing, no filler text, no emoji icons. Attached screenshots are layout references only (chart grid, comparison matrix, SWOT-style cards, memory timeline and graph). Use the colours above, not theirs, and copy no names or logos.

Navigation and contents:
1. **Dashboard:** totals for competitors, events, threats, opportunities; activity timeline; competitor comparison; pricing trends; feature launch trends; threat distribution; recent intelligence; AI strategic summary; memory status.
2. **Competitors:** cards, company info, products, history, pricing and features, strategic profile.
3. **Intelligence Feed:** search; filter by competitor and category; source URLs and dates; verified and unverified shown separately.
4. **AI Memory Center:** recent memories, recall search, operations log, historical events, reflections, cross-session proof.
5. **Strategic Analysis:** history comparisons, trend charts, patterns, evidence-backed insights.
6. **Threats & Opportunities:** severity, confidence, evidence, suggested responses.
7. **Recommendations:** actions, priority, rationale, related intelligence.
8. **AI Intelligence Chat:** input, history, competitor selector, evidence links.
9. **Reports:** generate, view, export PDF.
10. **Settings:** our company profile (TechNova), connection status for Groq, Hindsight and Supabase, demo data controls. Never display keys.

Every screen has loading, error and empty states. Every button works.

## 9. Security
`.env` for secrets, listed in `.gitignore`; `.env.example` with no real values: GROQ_API_KEY, GROQ_MODEL, HINDSIGHT_API_KEY, HINDSIGHT_BASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY. No keys in the frontend. Validate all input. When fetching a submitted URL, allow only public http/https addresses.

## 10. Demo scenario
Our company: TechNova. Competitors: TaskFlow, WorkSphere, PlanEdge. All synthetic data is labelled "Demo data" and never mixed up with real research.
TaskFlow (Competitor A) story, spread over the previous four months in this order:
1. Reduces pricing. 2. Launches AI automation. 3. Hires AI engineers. 4. Announces an enterprise partnership.
Add several events for WorkSphere and PlanEdge too. The seed script must retain all of them in Hindsight.

Test question 1: "Analyze TaskFlow's strategic direction over the previous four months. Connect its pricing, feature launches and hiring activities."
Then restart the backend, start a new session and ask: "What strategic changes did TaskFlow make previously?" The answer must come from Hindsight recall without re-entering anything.

## 11. Order of work
1. Setup and API configuration.
2. Backend and Supabase.
3. Intelligence collection.
4. Hindsight integration (test retain, recall and reflect separately).
5. Groq and agents. Then prove one end-to-end workflow: add event -> retain -> recall -> analysis.
6. React dashboard and all pages.
7. Integration, testing, PDF, demo.

## 12. How to work with me
First show: architecture, dependencies, verified docs, folder structure and the plan. Wait for my approval once. Then build phase by phase without stopping unless blocked.
After every phase give: files created and why, exact Windows CMD commands, how to run frontend and backend, test commands and results. Write complete code yourself in the files. Fix errors before continuing. No placeholder files, no TODOs, no fake API responses for core features.
If a service is unavailable, show an honest fallback with its limitation. Never simulate memory.
If you need a key or a manual step from me, say exactly what to do.

## 13. Done means
Runs locally on Windows 11; React and FastAPI work; Supabase and Hindsight Cloud connected; retain works; recall works across sessions; Groq analysis works; threats, opportunities and recommendations show with evidence and source URLs (demo items clearly marked as demo sources); dashboard is interactive; PDF exports; GitHub-ready with README and `docs/` (architecture, setup, demo script).
Finish with a PASS / FAIL / BLOCKED table for every module and criterion. Never mark PASS without testing.
