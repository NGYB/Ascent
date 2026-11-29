'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  CameraOff, 
  Mic, 
  MicOff, 
  Clock, 
  AlertTriangle, 
  Play, 
  Square, 
  Sparkles, 
  Bot, 
  CheckCircle2, 
  Volume2,
  HelpCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { AI_SCREENER_TIPS, analyzeTranscriptMetrics } from '@/lib/ai-interview';

interface AiScreenerSimulatorProps {
  questionText: string;
  questionIndex: number;
  totalQuestions: number;
  category: string;
  onFinishAnswer: (answerText: string, metrics: any) => void;
  submitting: boolean;
  disabled?: boolean;
}

export default function AiScreenerSimulator({
  questionText,
  questionIndex,
  totalQuestions,
  category,
  onFinishAnswer,
  submitting,
  disabled
}: AiScreenerSimulatorProps) {
  // Phase: 'prep' (30s) -> 'answering' (120s) -> 'review'
  const [phase, setPhase] = useState<'idle' | 'prep' | 'answering' | 'done'>('idle');
  const [prepTimeLeft, setPrepTimeLeft] = useState(30);
  const [answerTimeLeft, setAnswerTimeLeft] = useState(120);
  
  // Media streams
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Transcript state (Speech-to-Text or manual typing fallback)
  const [transcript, setTranscript] = useState('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Show tips accordion
  const [showTips, setShowTips] = useState(false);

  // Initialize camera & mic preview
  useEffect(() => {
    let stream: MediaStream | null = null;

    async function startMedia() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError('Camera API is not supported in this browser environment.');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: true
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraError('');
      } catch (err: any) {
        console.warn('Media preview permission denied or unavailable:', err);
        setCameraError('Camera/Mic preview is offline. You can still practice using the timed text response.');
        setCameraEnabled(false);
      }
    }

    if (cameraEnabled) {
      startMedia();
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraEnabled]);

  // Speech recognition initialization (Web Speech API)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let full = '';
          for (let i = 0; i < event.results.length; i++) {
            full += event.results[i][0].transcript + ' ';
          }
          setTranscript(full.trim());
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition error:', event.error);
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  // Prep Countdown Timer (30s)
  useEffect(() => {
    let timer: any = null;
    if (phase === 'prep') {
      if (prepTimeLeft > 0) {
        timer = setTimeout(() => setPrepTimeLeft(prev => prev - 1), 1000);
      } else {
        // Automatically start answering when prep timer finishes
        startAnswering();
      }
    }
    return () => clearTimeout(timer);
  }, [phase, prepTimeLeft]);

  // Answering Countdown Timer (120s max)
  useEffect(() => {
    let timer: any = null;
    if (phase === 'answering') {
      if (answerTimeLeft > 0) {
        timer = setTimeout(() => setAnswerTimeLeft(prev => prev - 1), 1000);
      } else {
        // Hard cutoff reached
        finishAndSubmit();
      }
    }
    return () => clearTimeout(timer);
  }, [phase, answerTimeLeft]);

  const startPrep = () => {
    setPhase('prep');
    setPrepTimeLeft(30);
    setAnswerTimeLeft(120);
    setTranscript('');
  };

  const startAnswering = () => {
    setPhase('answering');
    setAnswerTimeLeft(120);

    // Start speech recognition if supported and mic enabled
    if (micEnabled && recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setIsRecognizing(true);
      } catch (err) {
        console.warn('Recognition already started or blocked:', err);
      }
    }
  };

  const finishAndSubmit = () => {
    setPhase('done');

    if (recognitionRef.current && isRecognizing) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsRecognizing(false);
    }

    const timeSpent = 120 - answerTimeLeft;
    const metrics = analyzeTranscriptMetrics(transcript, Math.max(timeSpent, 5));
    onFinishAnswer(transcript, metrics);
  };

  const toggleMic = () => {
    if (streamRef.current) {
      const audioTracks = streamRef.current.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !micEnabled;
      });
      setMicEnabled(!micEnabled);
    }
  };

  const toggleCamera = () => {
    if (streamRef.current) {
      const videoTracks = streamRef.current.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = !cameraEnabled;
      });
      setCameraEnabled(!cameraEnabled);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Screener Status Banner */}
      <div className="p-3.5 bg-slate-900 text-white rounded-xl flex items-center justify-between gap-3 shadow-sm border border-slate-800">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wide uppercase text-indigo-300">
                AI One-Way Video Screener Mode
              </span>
              <span className="text-[10px] bg-indigo-900 text-indigo-200 px-1.5 py-0.2 rounded border border-indigo-700">
                Automated Screening
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              No live human interviewer • Automated transcript & STAR metric evaluation
            </p>
          </div>
        </div>

        {/* Phase Badges & Timers */}
        <div className="flex items-center gap-2">
          {phase === 'prep' && (
            <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 px-3 py-1 rounded-lg">
              <Clock className="h-3.5 w-3.5 animate-pulse text-amber-400" />
              <span className="text-xs font-bold font-mono">Thinking Time: {prepTimeLeft}s</span>
            </div>
          )}

          {phase === 'answering' && (
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border font-mono text-xs font-black transition-colors ${
              answerTimeLeft <= 15
                ? 'bg-rose-500/30 border-rose-500 text-rose-300 animate-pulse'
                : answerTimeLeft <= 35
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
            }`}>
              <div className="h-2 w-2 rounded-full bg-rose-500 animate-ping mr-0.5" />
              <span>Recording: {Math.floor(answerTimeLeft / 60)}:{String(answerTimeLeft % 60).padStart(2, '0')}</span>
            </div>
          )}

          {phase === 'idle' && (
            <span className="text-xs text-slate-400 font-medium">Ready to start</span>
          )}
        </div>
      </div>

      {/* Main Video & Live Transcription Split Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Camera Viewfinder */}
        <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative aspect-video sm:aspect-4/3 flex items-center justify-center shadow-inner">
          {cameraEnabled && !cameraError ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-6 space-y-2 text-slate-500">
              <CameraOff className="h-10 w-10 text-slate-600 stroke-1" />
              <span className="text-xs font-semibold text-slate-400">Camera Preview Offline</span>
              <p className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
                {cameraError || 'You can still practice your answers using speech-to-text or typing.'}
              </p>
            </div>
          )}

          {/* Eye-line Guidance Overlay */}
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
            <span className="px-2 py-0.5 bg-black/60 backdrop-blur-md rounded text-[10px] text-slate-300 border border-white/10 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-amber-400" />
              <span>Eyeline Tip: Look directly at the webcam lens</span>
            </span>
          </div>

          {/* Viewfinder Controls Overlay */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleCamera}
                className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
                title={cameraEnabled ? "Turn camera off" : "Turn camera on"}
              >
                {cameraEnabled ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4 text-rose-400" />}
              </button>

              <button
                type="button"
                onClick={toggleMic}
                className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
                title={micEnabled ? "Mute mic" : "Unmute mic"}
              >
                {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-rose-400" />}
              </button>
            </div>

            <div className="text-[10px] text-slate-400 font-mono">
              Privacy First: Video never leaves browser
            </div>
          </div>
        </div>

        {/* Right: Live Answer Transcript / Typing Workspace */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between shadow-sm space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
                <span>AI Transcript Feed (Live Speech-to-Text)</span>
              </span>
              {isRecognizing && (
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 animate-pulse flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                  <span>Listening...</span>
                </span>
              )}
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              disabled={submitting || phase === 'prep'}
              placeholder={
                phase === 'prep'
                  ? 'Use this 30s to structure your thoughts: Situation, Action, Metric...'
                  : phase === 'answering'
                  ? 'Speak aloud into your microphone (your words will transcribe here live), or type directly...'
                  : 'Click "Start 30s Prep" below to begin this simulated AI screen question.'
              }
              rows={8}
              className="w-full p-3.5 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none leading-relaxed"
            />
          </div>

          {/* Interactive Simulation Controls */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            {phase === 'idle' && (
              <button
                type="button"
                onClick={startPrep}
                disabled={disabled}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start 30s Prep Countdown</span>
              </button>
            )}

            {phase === 'prep' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startAnswering}
                  className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Skip Prep & Record Now ({prepTimeLeft}s left)</span>
                </button>
              </div>
            )}

            {phase === 'answering' && (
              <button
                type="button"
                onClick={finishAndSubmit}
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Finish & Submit Transcript ({answerTimeLeft}s left)</span>
              </button>
            )}

            {phase === 'done' && submitting && (
              <div className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>AI Screener Engine Evaluating Transcript...</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transparency & Privacy Disclosure Panel */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3 text-xs text-slate-700">
        <div className="flex items-center gap-2 pb-1 border-b border-blue-200/60">
          <div className="h-5 w-5 rounded-full bg-blue-100 border border-blue-300 flex items-center justify-center shrink-0">
            <span className="text-blue-600 font-black text-[10px]">i</span>
          </div>
          <span className="font-black text-slate-800 uppercase tracking-wide text-[11px]">How This Simulator Works — Transparency Notes</span>
        </div>

        <ul className="space-y-2.5">
          {/* 1. Firefox warning */}
          <li className="flex items-start gap-2.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">Firefox users may encounter issues.</span>{' '}
              Speech recognition (Web Speech API) is disabled by default in Firefox. Use Chrome or Edge for the best experience, or type your answer directly into the transcript box above.
            </div>
          </li>

          {/* 2. No video saved */}
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">No video is saved.</span>{' '}
              Your camera feed is a live mirror rendered locally in your browser only. No video is recorded, stored to disk, or uploaded anywhere — not even temporarily.
            </div>
          </li>

          {/* 3. No video sent to Gemini */}
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">No video is sent to Gemini.</span>{' '}
              Gemini only receives your spoken or typed transcript — not video frames, images, or audio streams. The &ldquo;Look directly into the camera lens&rdquo; tip is <em>candidate coaching for your practice</em>, not an automated computer vision audit.
            </div>
          </li>

          {/* 4. What Gemini actually scores */}
          <li className="flex items-start gap-2.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">Gemini&apos;s evaluation rubric scores from the transcript only:</span>
              <ul className="mt-1 ml-3 space-y-0.5 list-disc text-slate-600">
                <li>STAR methodology (Situation, Action, Result signposting)</li>
                <li>Measurable numbers and metrics in your answer</li>
                <li>Role keyword and competency density</li>
                <li>Pacing and filler words (derived from the text stream)</li>
              </ul>
            </div>
          </li>

          {/* 5. Limitation */}
          <li className="flex items-start gap-2.5">
            <AlertTriangle className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">What this app cannot judge:</span>{' '}
              visual appearance, facial expressions, or eye movement. No automated scoring is applied to anything except the words in your transcript.
            </div>
          </li>
        </ul>
      </div>

      {/* Accordion: How AI Screeners Score Candidates */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => setShowTips(!showTips)}
          className="w-full p-3.5 flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-indigo-500" />
            <span>How One-Way AI Screeners Score You (Strategy & Tips)</span>
          </div>
          {showTips ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showTips && (
          <div className="p-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200/60 bg-white">
            {AI_SCREENER_TIPS.map((tip, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-900 text-xs">{tip.title}</h5>
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800">
                    {tip.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {tip.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
