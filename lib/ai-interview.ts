// Types and helpers for AI One-Way Video Screener Mode (e.g. HireVue / Modern Hire)

export type InterviewMode = 'standard' | 'ai_screener';

export interface AiScreenerMetrics {
  prepTimeSeconds: number; // typically 30s
  maxResponseTimeSeconds: number; // typically 120s
  actualTimeUsedSeconds: number;
  wordCount: number;
  wordsPerMinute: number;
  pacingVerdict: 'optimal' | 'rushed' | 'slow';
  fillerWordsCount: number;
  fillerWordsFound: string[];
  competencyKeywordsMatched: string[];
  starBreakdown: {
    situationPresent: boolean;
    taskActionPresent: boolean;
    resultImpactPresent: boolean;
    metricsPresent: boolean;
  };
  hirevuePassProbability: 'high' | 'moderate' | 'needs_work';
  verdictSummary: string;
}

export interface AiInterviewTip {
  title: string;
  category: 'timer' | 'nlp_parser' | 'webcam' | 'star';
  description: string;
  badge: string;
}

export const AI_SCREENER_TIPS: AiInterviewTip[] = [
  {
    title: 'The 30-Second Think Rule',
    category: 'timer',
    badge: 'Timer Strategy',
    description: 'Do not write out full sentences. Jot down 3 anchor points on a sticky note: 1) What was the challenge, 2) Your personal action verb, 3) The metric outcome.'
  },
  {
    title: 'NLP Signposting for AI Parsers',
    category: 'nlp_parser',
    badge: 'Algorithm Friendly',
    description: 'AI screeners transcribe your speech into text first. Explicitly speak transition phrases: "The situation was...", "My specific action was...", "The measurable outcome was..." so the parser indexes your STAR response.'
  },
  {
    title: 'Camera Lens Eyeline',
    category: 'webcam',
    badge: 'Visual Poise',
    description: 'Position your browser window so the question prompt sits directly below your camera lens. Look directly into the camera lens, not down at your own preview.'
  },
  {
    title: 'The 90-Second Sweet Spot',
    category: 'timer',
    badge: 'Time Economy',
    description: 'Most platforms cut off at 120s. Aim to conclude your business impact by 90–100 seconds to avoid the brutal mid-sentence cutoff.'
  }
];

// Client-side text analysis for transcripts
export function analyzeTranscriptMetrics(transcript: string, timeSeconds: number): {
  wordCount: number;
  wordsPerMinute: number;
  pacingVerdict: 'optimal' | 'rushed' | 'slow';
  fillerWordsCount: number;
  fillerWordsFound: string[];
  metricsPresent: boolean;
  starBreakdown: {
    situationPresent: boolean;
    taskActionPresent: boolean;
    resultImpactPresent: boolean;
    metricsPresent: boolean;
  };
} {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const minutes = Math.max(timeSeconds / 60, 0.2);
  const wpm = Math.round(wordCount / minutes);

  let pacingVerdict: 'optimal' | 'rushed' | 'slow' = 'optimal';
  if (wpm > 165) pacingVerdict = 'rushed';
  else if (wpm < 105 && wordCount > 20) pacingVerdict = 'slow';

  // Common filler patterns
  const fillerRegex = /\b(um|uh|like|you know|basically|actually|sort of|kind of|i mean|so yeah)\b/gi;
  const matches = transcript.match(fillerRegex) || [];
  const fillerWordsFound = Array.from(new Set(matches.map(m => m.toLowerCase())));

  // Check metrics: numbers, %, $, scale
  const hasNumbers = /\d+|percent|%|\$|increase|decrease|reduced|revenue|headcount|growth/i.test(transcript);

  // Check STAR markers
  const hasSituation = /situation|context|problem|challenge|faced with|initially|background/i.test(transcript);
  const hasAction = /action|i led|i built|i designed|i implemented|i created|i spearheaded|i orchestrated|my role was/i.test(transcript);
  const hasResult = /result|outcome|impact|achieved|improved|delivered|consequently|as a result/i.test(transcript);

  return {
    wordCount,
    wordsPerMinute: wpm,
    pacingVerdict,
    fillerWordsCount: matches.length,
    fillerWordsFound,
    metricsPresent: hasNumbers,
    starBreakdown: {
      situationPresent: hasSituation,
      taskActionPresent: hasAction,
      resultImpactPresent: hasResult,
      metricsPresent: hasNumbers
    }
  };
}
