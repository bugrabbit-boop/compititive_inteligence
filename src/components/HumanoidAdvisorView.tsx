import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  CheckCircle2,
  TrendingUp,
  Layers,
  Loader2,
} from 'lucide-react';
import type {
  AdvisorMessage,
  AdvisorTurnResponse,
  CompetitorProfile,
  IntelligenceEvent,
  StrategicPrediction,
  UserWorkspaceProfile,
} from '../types/intel';

interface HumanoidAdvisorViewProps {
  profile: UserWorkspaceProfile | null;
  competitors: CompetitorProfile[];
  events: IntelligenceEvent[];
  predictions: StrategicPrediction[];
  messages: AdvisorMessage[];
  onSaveTurn: (
    userQuestion: string,
    advisorReply: {
      text: string;
      forecastSummary: string;
      confidence: number;
      recommendedAction: string;
    },
  ) => Promise<void>;
}

type AgentState = 'idle' | 'listening' | 'thinking' | 'speaking';

const QUICK_PROMPTS = [
  "Predict next quarter's financial impact from our competitors' 6-month moves.",
  'Connect pricing shifts, launches, and hiring patterns into one strategic forecast.',
  'Where is the strongest business-sector opportunity for our partners right now?',
];

export function HumanoidAdvisorView({
  profile,
  competitors,
  events,
  predictions,
  messages,
  onSaveTurn,
}: HumanoidAdvisorViewProps) {
  const [agentState, setAgentState] = useState<AgentState>('idle');
  const [inputText, setInputText] = useState('');
  const [voiceName, setVoiceName] = useState<'Kore' | 'Charon' | 'Zephyr'>('Kore');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [mouthLevel, setMouthLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [latestStructured, setLatestStructured] = useState<AdvisorTurnResponse | null>(null);
  const [blink, setBlink] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Subtle natural eye blink for the humanoid face
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 160);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, latestStructured]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopPlayback = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setMouthLevel(0);
    setAgentState('idle');
  };

  const speakResponse = async (text: string) => {
    if (!autoSpeak || !text.trim()) {
      setAgentState('idle');
      return;
    }
    try {
      const res = await fetch('/api/voice/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: voiceName }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        setAgentState('idle');
        return;
      }

      stopPlayback();
      setAgentState('speaking');

      const audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      // Drive real-time humanoid mouth & waveform with Web Audio AnalyserNode
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyser.connect(ctx.destination);

        const buffer = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!audioRef.current || audioRef.current.paused || audioRef.current.ended) {
            setMouthLevel(0);
            return;
          }
          analyser.getByteFrequencyData(buffer);
          const avg = buffer.reduce((acc, v) => acc + v, 0) / buffer.length;
          setMouthLevel(Math.min(1, avg / 95));
          animFrameRef.current = requestAnimationFrame(tick);
        };
        animFrameRef.current = requestAnimationFrame(tick);
      } catch {
        // Fallback cadence animation if AudioContext connection fails
        let phase = 0;
        const fallbackTick = () => {
          if (!audioRef.current || audioRef.current.paused || audioRef.current.ended) {
            setMouthLevel(0);
            return;
          }
          phase += 0.25;
          setMouthLevel(0.35 + Math.abs(Math.sin(phase)) * 0.55);
          animFrameRef.current = requestAnimationFrame(fallbackTick);
        };
        animFrameRef.current = requestAnimationFrame(fallbackTick);
      }

      audio.onended = () => {
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        setMouthLevel(0);
        setAgentState('idle');
      };

      await audio.play();
    } catch {
      setMouthLevel(0);
      setAgentState('idle');
    }
  };

  const askAdvisor = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean) return;

    stopPlayback();
    setError(null);
    setAgentState('thinking');
    setInputText('');

    try {
      const res = await fetch('/api/agent/converse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          companyProfile: profile
            ? {
                companyName: profile.companyName,
                sector: profile.sector,
                coreAdvantage: profile.coreAdvantage,
              }
            : {},
          competitors: competitors.map((c) => ({
            name: c.name,
            sector: c.sector,
            currentPriceMonthly: c.currentPriceMonthly,
            estimatedArr: c.estimatedArr,
            hiringVelocity: c.hiringVelocity,
            marketSharePct: c.marketSharePct,
            summary: c.summary,
          })),
          events: events.map((e) => ({
            competitorName: e.competitorName,
            category: e.category,
            title: e.title,
            detail: e.detail,
            financialImpact: e.financialImpact,
            priceSnapshot: e.priceSnapshot,
            eventDate: e.eventDate,
          })),
          predictions: predictions.map((p) => ({
            kind: p.kind,
            title: p.title,
            summary: p.summary,
            confidence: p.confidence,
          })),
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as AdvisorTurnResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Advisor could not complete the analysis.');
      }

      setLatestStructured(data);
      await onSaveTurn(clean, {
        text: data.spokenReply,
        forecastSummary: data.financialForecast,
        confidence: data.confidence,
        recommendedAction: data.recommendedAction,
      });

      await speakResponse(data.spokenReply);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach Aria.');
      setAgentState('idle');
    }
  };

  const handleToggleVoiceRecord = async () => {
    setError(null);
    if (agentState === 'listening' && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }

    stopPlayback();

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Type your question below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        if (blob.size < 200) {
          setAgentState('idle');
          return;
        }
        setAgentState('thinking');
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => {
              const result = String(reader.result || '');
              resolve(result.split(',')[1] || '');
            };
            reader.onerror = () => reject(new Error('Failed to read audio recording.'));
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: base64, mimeType }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Transcription failed.');
          }
          const transcript = (data.transcript || '').trim();
          if (!transcript) {
            setError('No speech detected. Try speaking closer to the microphone or type below.');
            setAgentState('idle');
            return;
          }
          await askAdvisor(transcript);
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : 'Voice transcription failed.');
          setAgentState('idle');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setAgentState('listening');
    } catch (err: unknown) {
      console.error('Microphone access denied or failed:', err);
      setError('Microphone permission denied. Enable microphone access in your browser settings or type your question below.');
      setAgentState('idle');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await askAdvisor(inputText);
  };

  const stateLabel =
    agentState === 'listening'
      ? 'Listening to partner...'
      : agentState === 'thinking'
        ? 'Reasoning across 6-month memory...'
        : agentState === 'speaking'
          ? 'Speaking briefing...'
          : 'Ready for strategic briefing';

  const mouthHeight = agentState === 'speaking' ? 4 + mouthLevel * 18 : 3;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      {/* Left: Humanoid AI Voice Stage */}
      <section
        aria-label="Humanoid AI Strategist"
        className="xl:col-span-5 bg-slate-900 text-slate-100 rounded-xl p-6 flex flex-col justify-between border border-slate-800"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Aria — Humanoid AI Strategist</h2>
            <p className="text-xs text-slate-400 mt-0.5">{stateLabel}</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select AI voice persona"
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as 'Kore' | 'Charon' | 'Zephyr')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="Kore">Aria (Strategist)</option>
              <option value="Charon">Marcus (CFO)</option>
              <option value="Zephyr">Elena (Analyst)</option>
            </select>

            <button
              type="button"
              onClick={() => {
                if (agentState === 'speaking') stopPlayback();
                setAutoSpeak((v) => !v);
              }}
              className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
              title={autoSpeak ? 'Mute AI voice output' : 'Enable AI voice output'}
              aria-label={autoSpeak ? 'Mute AI voice output' : 'Enable AI voice output'}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4 text-blue-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
        </div>

        {/* Expressive SVG Humanoid Visual */}
        <div className="my-6 flex flex-col items-center justify-center relative py-4">
          <svg
            viewBox="0 0 280 280"
            className="w-60 h-60 sm:w-64 sm:h-64"
            role="img"
            aria-label={`Humanoid AI strategist interface currently ${agentState}`}
          >
            <defs>
              <radialGradient id="haloGrad" cx="50%" cy="45%" r="50%">
                <stop
                  offset="0%"
                  stopColor={
                    agentState === 'listening'
                      ? '#10B981'
                      : agentState === 'thinking'
                        ? '#F59E0B'
                        : '#3B82F6'
                  }
                  stopOpacity="0.28"
                />
                <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="bustGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
              <linearGradient id="faceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
            </defs>

            {/* Ambient Resonance Halo */}
            <circle cx="140" cy="130" r="122" fill="url(#haloGrad)" />

            {/* Outer telemetry ring */}
            <circle
              cx="140"
              cy="130"
              r={agentState === 'speaking' ? 104 + mouthLevel * 8 : agentState === 'listening' ? 108 : 100}
              fill="none"
              stroke={
                agentState === 'listening'
                  ? '#10B981'
                  : agentState === 'thinking'
                    ? '#F59E0B'
                    : '#3B82F6'
              }
              strokeWidth="1.5"
              strokeOpacity="0.45"
              strokeDasharray={agentState === 'thinking' ? '8 6' : 'none'}
            />

            {/* Shoulders & Executive Collar */}
            <path
              d="M52 252 C58 205, 92 192, 140 192 C188 192, 222 205, 228 252 Z"
              fill="url(#bustGrad)"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path d="M116 193 L140 226 L164 193" fill="none" stroke="#60A5FA" strokeWidth="2" />

            {/* Neck */}
            <rect x="122" y="168" width="36" height="32" rx="12" fill="#94A3B8" />

            {/* Sculpted Head Silhouette */}
            <path
              d="M90 112 C90 70, 112 52, 140 52 C168 52, 190 70, 190 112 C190 152, 168 178, 140 178 C112 178, 90 152, 90 112 Z"
              fill="url(#faceGrad)"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />

            {/* Sleek Neural Crown / Headset Accent */}
            <path
              d="M88 106 C88 64, 112 46, 140 46 C168 46, 192 64, 192 106"
              fill="none"
              stroke="#2563EB"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="88" cy="112" r="7" fill="#1E293B" stroke="#3B82F6" strokeWidth="2" />
            <circle cx="192" cy="112" r="7" fill="#1E293B" stroke="#3B82F6" strokeWidth="2" />

            {/* Eyes */}
            <ellipse
              cx="119"
              cy="108"
              rx="7.5"
              ry={blink ? 1 : 6.5}
              fill="#0F172A"
            />
            <ellipse
              cx="161"
              cy="108"
              rx="7.5"
              ry={blink ? 1 : 6.5}
              fill="#0F172A"
            />
            {!blink && (
              <>
                <circle cx="121" cy="106" r="2.2" fill="#60A5FA" />
                <circle cx="163" cy="106" r="2.2" fill="#60A5FA" />
              </>
            )}

            {/* Eyebrows */}
            <path
              d={agentState === 'thinking' ? 'M109 94 Q119 90 129 95' : 'M109 96 Q119 93 129 96'}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d={agentState === 'thinking' ? 'M151 95 Q161 90 171 94' : 'M151 96 Q161 93 171 96'}
              fill="none"
              stroke="#334155"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Subtle Nose Bridge */}
            <path d="M140 112 L137 128 L143 130" fill="none" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />

            {/* Reactive Speaking Mouth & Acoustic Bar */}
            <rect
              x="125"
              y={144 - mouthHeight / 2}
              width="30"
              height={mouthHeight}
              rx={Math.min(10, mouthHeight / 2)}
              fill="#0F172A"
              stroke="#3B82F6"
              strokeWidth="1.4"
            />
          </svg>

          {/* Acoustic Waveform Strip */}
          <div className="mt-2 flex items-center justify-center gap-1 h-7" aria-hidden="true">
            {[0.35, 0.7, 1, 0.85, 0.55, 0.95, 0.65, 0.4].map((weight, idx) => {
              const active = agentState === 'speaking' || agentState === 'listening';
              const barHeight = active
                ? Math.max(4, Math.round((agentState === 'speaking' ? mouthLevel : 0.6) * weight * 26))
                : 4;
              return (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    agentState === 'listening'
                      ? 'bg-emerald-400'
                      : agentState === 'speaking'
                        ? 'bg-blue-400'
                        : 'bg-slate-700'
                  }`}
                  style={{ height: `${barHeight}px` }}
                />
              );
            })}
          </div>
        </div>

        {/* Voice Interaction Trigger & Memory Coverage */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleVoiceRecord}
              disabled={agentState === 'thinking'}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                agentState === 'listening'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
              }`}
            >
              {agentState === 'listening' ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>Stop & Send Voice</span>
                </>
              ) : agentState === 'thinking' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Memory...</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Speak to Aria</span>
                </>
              )}
            </button>

            {agentState === 'speaking' && (
              <button
                type="button"
                onClick={stopPlayback}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop Audio</span>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Memory Loaded</span>
            <span className="font-mono text-slate-200">
              {competitors.length} competitors · {events.length} historical events
            </span>
          </div>
        </div>
      </section>

      {/* Right: Conversational Intelligence & Evidence Panel */}
      <section
        aria-label="Strategic Dialogue and Predictions"
        className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[580px]"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Partner Briefing & Financial Q&A
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every answer cites cumulative competitor memory and separates facts from forecasts
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{messages.length} turns</span>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[420px]">
          {messages.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                Ask Aria about competitor trajectories, financial risks, or sector openings.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Click "Speak to Aria" to talk with your microphone, or choose a partner question
                below to hear a spoken intelligence briefing.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border ${
                  msg.role === 'user'
                    ? 'bg-slate-50 border-slate-200 ml-8'
                    : 'bg-white border-slate-200 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-1.5">
                  <span className="font-semibold text-slate-800">
                    {msg.role === 'user' ? 'Business Partner' : 'Aria · Strategic Advisor'}
                  </span>
                  {msg.role === 'advisor' && (
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-blue-700">{msg.confidence}% confidence</span>
                      <button
                        type="button"
                        onClick={() => void speakResponse(msg.text)}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-600 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Play</span>
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-800 leading-relaxed">{msg.text}</p>

                {msg.role === 'advisor' && msg.forecastSummary && (
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                        <span>Financial Forecast</span>
                      </div>
                      <p className="mt-1 text-slate-600 leading-relaxed">{msg.forecastSummary}</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2.5">
                      <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Partner Action</span>
                      </div>
                      <p className="mt-1 text-slate-600 leading-relaxed">{msg.recommendedAction}</p>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {latestStructured && (
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5 text-xs">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Cumulative Evidence & Pattern Chain</span>
              </div>
              <p className="text-slate-700 leading-relaxed">{latestStructured.cumulativePattern}</p>
              {latestStructured.facts.length > 0 && (
                <ul className="space-y-1 text-slate-600 list-disc list-inside">
                  {latestStructured.facts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Quick Partner Prompts & Input */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3 rounded-b-xl">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={agentState === 'thinking'}
                onClick={() => void askAdvisor(q)}
                className="text-left px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={agentState === 'thinking'}
              placeholder="Ask Aria about financial forecasts, competitor pricing, or sector risks..."
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={agentState === 'thinking' || !inputText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask Aria</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
