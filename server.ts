import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

function getAudioAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractUrlCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return sources;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'competitoriq-server' });
  });

  // 1. Live Web Search Research on a Competitor
  app.post('/api/intel/research', async (req, res) => {
    try {
      const competitorName =
        typeof req.body?.competitorName === 'string' ? req.body.competitorName.trim() : '';
      const website = typeof req.body?.website === 'string' ? req.body.website.trim() : '';
      const sector = typeof req.body?.sector === 'string' ? req.body.sector.trim() : 'Technology';

      if (!competitorName || competitorName.length > 80) {
        res.status(400).json({ error: 'Provide a valid competitor name.' });
        return;
      }

      const ai = getAiClient();
      const searchInteraction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are a competitive intelligence researcher. Search public web sources for recent real-world announcements, pricing changes, product launches, hiring trends, partnerships, and financial news for the specified company. Never fabricate facts or URLs. If little public data is found, state that clearly.',
        input: `Research recent competitive and financial moves for "${competitorName}" (${website || 'public web'}) in the "${sector}" sector. Focus on pricing, feature launches, hiring patterns, messaging shifts, partnerships, and financial updates.`,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const findingsText = searchInteraction.output_text?.trim() || '';
      const citations = extractUrlCitations(searchInteraction as never);

      if (!findingsText) {
        res.json({ events: [], citations: [], note: 'No public findings returned.' });
        return;
      }

      const structuredInteraction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Convert the verified research summary and citation URLs into 2 to 4 structured competitor intelligence events. Only include facts supported by the research text. Do not invent URLs; pick matching URLs from the provided citations list or leave sourceUrl empty.',
        input: `Competitor: ${competitorName}\nResearch summary:\n${findingsText}\n\nCitations:\n${JSON.stringify(citations)}`,
        generation_config: { thinking_level: 'high' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              events: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: {
                      type: 'string',
                      enum: ['pricing', 'feature_launch', 'hiring', 'messaging', 'partnership', 'financial'],
                    },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                    financialImpact: {
                      type: 'string',
                      enum: ['positive', 'neutral', 'pressure', 'high_risk'],
                    },
                    eventDate: { type: 'string' },
                    sourceUrl: { type: 'string' },
                  },
                  required: ['category', 'title', 'detail', 'financialImpact', 'eventDate', 'sourceUrl'],
                },
              },
            },
            required: ['summary', 'events'],
          },
        },
      });

      const parsed = JSON.parse(structuredInteraction.output_text?.trim() || '{"summary":"","events":[]}');
      res.json({ ...parsed, citations });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Research request failed.';
      console.error('Intel research error:', message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Analyze Submitted Public URL via url_context
  app.post('/api/intel/extract-url', async (req, res) => {
    try {
      const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      const competitorName =
        typeof req.body?.competitorName === 'string' ? req.body.competitorName.trim() : '';

      if (!isSafePublicHttpUrl(url)) {
        res.status(400).json({ error: 'Provide a valid public http:// or https:// URL.' });
        return;
      }

      const ai = getAiClient();
      const contextInteraction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Read the provided URL and extract factual competitive intelligence relevant to pricing, product launches, hiring, messaging, partnerships, or financial signals. Never fabricate information not present on the page.',
        input: `Competitor: "${competitorName || 'Target Competitor'}"\nAnalyze this public page: ${url}`,
        tools: [{ type: 'url_context' }],
        store: false,
      });

      const rawPageSummary = contextInteraction.output_text?.trim() || '';
      const structured = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Structure the extracted page intelligence into a single concise intelligence event JSON object.',
        input: `Page URL: ${url}\nExtracted notes:\n${rawPageSummary}`,
        generation_config: { thinking_level: 'high' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                enum: ['pricing', 'feature_launch', 'hiring', 'messaging', 'partnership', 'financial'],
              },
              title: { type: 'string' },
              detail: { type: 'string' },
              financialImpact: {
                type: 'string',
                enum: ['positive', 'neutral', 'pressure', 'high_risk'],
              },
              priceSnapshot: { type: 'number' },
              eventDate: { type: 'string' },
            },
            required: ['category', 'title', 'detail', 'financialImpact', 'priceSnapshot', 'eventDate'],
          },
        },
      });

      const parsed = JSON.parse(structured.output_text?.trim() || '{}');
      res.json({ ...parsed, sourceUrl: url });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'URL extraction failed.';
      console.error('URL extract error:', message);
      res.status(500).json({ error: message });
    }
  });

  // 3. Cumulative 6-Month Pattern Detection, Financial Forecast & SWOT Analysis
  app.post('/api/intel/analyze-landscape', async (req, res) => {
    try {
      const companyProfile = req.body?.companyProfile ?? {};
      const competitors = Array.isArray(req.body?.competitors) ? req.body.competitors.slice(0, 15) : [];
      const events = Array.isArray(req.body?.events) ? req.body.events.slice(0, 80) : [];

      if (competitors.length === 0 || events.length === 0) {
        res.status(400).json({
          error: 'Track at least one competitor and one historical intelligence event before running cumulative analysis.',
        });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are CompetitorIQ, an elite Competitive & Financial Intelligence Strategist. Analyze cumulative multi-month competitor activity (pricing shifts, feature launches, hiring velocity, messaging shifts, partnerships, and financial cues) to detect non-obvious multi-month patterns, build a SWOT matrix for our business partner, and forecast financial and business-sector impacts. Separate observed facts from forecasts. Never state forecasts as guarantees—provide calibrated confidence (0-100) and cite specific historical event titles in evidenceTitles.',
        input: JSON.stringify({
          ourCompany: companyProfile,
          competitors,
          sixMonthTimelineEvents: events,
        }),
        generation_config: { thinking_level: 'high' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveBrief: { type: 'string' },
              cumulativePatterns: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    patternName: { type: 'string' },
                    competitorName: { type: 'string' },
                    sequenceExplanation: { type: 'string' },
                    financialImplication: { type: 'string' },
                  },
                  required: ['patternName', 'competitorName', 'sequenceExplanation', 'financialImplication'],
                },
              },
              predictions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kind: {
                      type: 'string',
                      enum: ['forecast', 'threat', 'opportunity', 'strength', 'weakness'],
                    },
                    title: { type: 'string' },
                    summary: { type: 'string' },
                    confidence: { type: 'number' },
                    severity: {
                      type: 'string',
                      enum: ['low', 'medium', 'high', 'critical'],
                    },
                    horizon: { type: 'string' },
                    suggestedAction: { type: 'string' },
                    evidenceTitles: { type: 'string' },
                  },
                  required: [
                    'kind',
                    'title',
                    'summary',
                    'confidence',
                    'severity',
                    'horizon',
                    'suggestedAction',
                    'evidenceTitles',
                  ],
                },
              },
            },
            required: ['executiveBrief', 'cumulativePatterns', 'predictions'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Intelligence engine returned an empty response.' });
        return;
      }

      res.json(JSON.parse(raw));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Landscape analysis failed.';
      console.error('Analyze landscape error:', message);
      res.status(500).json({ error: message });
    }
  });

  // 4. Humanoid AI Advisor Conversational Reasoning Endpoint
  app.post('/api/agent/converse', async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const companyProfile = req.body?.companyProfile ?? {};
      const competitors = Array.isArray(req.body?.competitors) ? req.body.competitors.slice(0, 15) : [];
      const events = Array.isArray(req.body?.events) ? req.body.events.slice(0, 80) : [];
      const predictions = Array.isArray(req.body?.predictions) ? req.body.predictions.slice(0, 30) : [];
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

      if (!question || question.length > 1000) {
        res.status(400).json({ error: 'Please ask a question between 1 and 1000 characters.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are Aria, the Humanoid Competitive & Financial Intelligence Advisor for business partners. You speak clearly, warmly, and decisively like an executive boardroom partner. Always ground your answer in the cumulative 6-month competitor memory provided. If the cumulative history does not contain enough evidence, say so honestly instead of guessing. In `spokenReply`, write natural spoken prose (3-4 crisp sentences, no markdown bullets or symbols) suitable for neural voice synthesis. In `facts`, list 2-4 concrete cited moves from memory. In `cumulativePattern`, explain the cross-month causal chain. In `financialForecast`, provide the business-sector financial prediction with calibrated confidence.',
        input: JSON.stringify({
          partnerQuestion: question,
          ourCompany: companyProfile,
          competitors,
          sixMonthMemory: events,
          activeForecastsAndSwot: predictions,
          recentConversation: history,
        }),
        generation_config: { thinking_level: 'high' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              spokenReply: { type: 'string' },
              facts: { type: 'array', items: { type: 'string' } },
              cumulativePattern: { type: 'string' },
              financialForecast: { type: 'string' },
              confidence: { type: 'number' },
              recommendedAction: { type: 'string' },
            },
            required: [
              'spokenReply',
              'facts',
              'cumulativePattern',
              'financialForecast',
              'confidence',
              'recommendedAction',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Advisor returned an empty response.' });
        return;
      }

      res.json(JSON.parse(raw));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Advisor conversation failed.';
      console.error('Agent converse error:', message);
      res.status(500).json({ error: message });
    }
  });

  // 5. Voice Transcription (gemini-3.5-transcribe on v1beta)
  app.post('/api/voice/transcribe', async (req, res) => {
    try {
      const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';

      if (!audioBase64) {
        res.status(400).json({ error: 'Missing recorded audio payload.' });
        return;
      }

      const audioAi = getAudioAiClient();
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transcribe the user question accurately in plain text.',
          },
        ],
        store: false,
      });

      res.json({ transcript: interaction.output_text?.trim() || '' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Audio transcription failed.';
      console.error('Voice transcribe error:', message);
      res.status(500).json({ error: message });
    }
  });

  // 6. Neural Speech Synthesis for Humanoid Advisor (gemini-3.8-flash-lite-tts on v1beta)
  app.post('/api/voice/speak', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const voice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';
      const allowedVoices = ['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir'];
      const chosenVoice = allowedVoices.includes(voice) ? voice : 'Kore';

      if (!text) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const audioAi = getAudioAiClient();
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.slice(0, 1500),
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Confident, articulate executive intelligence strategist',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice: chosenVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Speech synthesizer returned no audio.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Speech synthesis failed.';
      console.error('Voice speak error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CompetitorIQ server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
