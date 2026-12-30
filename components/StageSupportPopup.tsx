'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import {
  X,
  Sparkles,
  MessageSquare,
  Heart,
  PartyPopper,
  ArrowRight,
  Calendar,
} from 'lucide-react';

export type KeyStagePopupType = 'INTERVIEWING' | 'REJECTED' | 'OFFER';

export interface StagePopupState {
  stage: KeyStagePopupType;
  jobTitle: string;
  company: string;
  rejectedFromStage?: 'APPLIED' | 'INTERVIEWING' | 'OFFER';
  tailoredResumeId?: string;
}

interface StageSupportPopupProps {
  popup: StagePopupState | null;
  onClose: () => void;
}

interface StageCopy {
  badge: string;
  title: string;
  body: string;
  ctaLabel?: string;
  accentWrapper: string;
  badgeStyle: string;
  iconBg: string;
  ctaStyle: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0ms', color: 'bg-amber-400', size: 'w-2 h-2 rotate-12' },
  { left: '18%', delay: '120ms', color: 'bg-indigo-500', size: 'w-1.5 h-3 -rotate-12' },
  { left: '30%', delay: '60ms', color: 'bg-emerald-400', size: 'w-2 h-2 rotate-45' },
  { left: '44%', delay: '180ms', color: 'bg-rose-400', size: 'w-1.5 h-2.5 rotate-12' },
  { left: '58%', delay: '90ms', color: 'bg-sky-400', size: 'w-2 h-2 -rotate-45' },
  { left: '72%', delay: '150ms', color: 'bg-amber-300', size: 'w-1.5 h-3 rotate-12' },
  { left: '84%', delay: '40ms', color: 'bg-violet-500', size: 'w-2 h-2 rotate-45' },
  { left: '92%', delay: '200ms', color: 'bg-emerald-500', size: 'w-1.5 h-2.5 -rotate-12' },
] as const;

function getStageConfig(popup: StagePopupState): StageCopy {
  const roleLabel = popup.jobTitle;
  const hasCompany = popup.company && popup.company !== 'Not Provided';
  const roleContext = hasCompany ? `${roleLabel} at ${popup.company}` : roleLabel;

  switch (popup.stage) {
    case 'INTERVIEWING':
      return {
        badge: 'Interview Stage',
        title: 'You earned the conversation!',
        body: `Landing an interview for ${roleContext} is real momentum. Run through a few likely questions in Interview Prep so your STAR stories feel sharp and natural.`,
        ctaLabel: 'Practice in Interview Prep',
        accentWrapper: 'border-sky-200 bg-white ring-1 ring-sky-100',
        badgeStyle: 'bg-sky-50 text-sky-800 border-sky-200',
        iconBg: 'bg-sky-100 text-sky-700',
        ctaStyle: 'bg-sky-600 hover:bg-sky-700 text-white',
        Icon: Calendar,
      };
    case 'REJECTED': {
      const madeInterview =
        popup.rejectedFromStage === 'INTERVIEWING' || popup.rejectedFromStage === 'OFFER';
      return {
        badge: 'Keep Moving Forward',
        title: madeInterview
          ? 'Getting to interviews proves your value.'
          : 'Rejections sting — keep your head up.',
        body: madeInterview
          ? `Not getting ${roleContext} still hurts, especially after interviewing. Every round builds pattern recognition — try a low-pressure mock question when you feel ready to bounce back stronger.`
          : `Passing on ${roleContext} is often down to timing or headcount, not your worth. Take a breather, stay steady, and sharpen your stories in Interview Prep whenever you are ready.`,
        ctaLabel: 'Sharpen Up in Interview Prep',
        accentWrapper: 'border-slate-200 bg-white ring-1 ring-indigo-100',
        badgeStyle: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        iconBg: 'bg-rose-50 text-rose-600',
        ctaStyle: 'bg-indigo-600 hover:bg-indigo-700 text-white',
        Icon: Heart,
      };
    }
    case 'OFFER':
      return {
        badge: 'Offer Received!',
        title: 'Congratulations — you landed an offer!',
        body: `Incredible milestone on ${roleContext}! All the tailoring, preparation, and persistence paid off. Take a moment to celebrate this win.`,
        accentWrapper: 'border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/80 ring-2 ring-amber-200/70',
        badgeStyle: 'bg-amber-100 text-amber-900 border-amber-300',
        iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm',
        ctaStyle: 'bg-emerald-600 hover:bg-emerald-700 text-white',
        Icon: PartyPopper,
      };
  }
}

export default function StageSupportPopup({ popup, onClose }: StageSupportPopupProps) {
  useEffect(() => {
    if (!popup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [popup, onClose]);

  if (!popup) return null;

  const config = getStageConfig(popup);
  const { Icon } = config;

  const handlePracticeClick = () => {
    if (popup.tailoredResumeId) {
      try {
        sessionStorage.setItem('ascent_interview_preselect_resume', popup.tailoredResumeId);
      } catch {}
    }
    onClose();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 left-4 sm:left-auto sm:right-6 md:bottom-6 z-50 sm:w-[380px] animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <div className={`relative rounded-2xl border shadow-xl p-4 space-y-3 overflow-hidden ${config.accentWrapper}`}>
        {/* Celebratory confetti burst for Offer stage */}
        {popup.stage === 'OFFER' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                style={{ left: piece.left, animationDelay: piece.delay }}
                className={`absolute top-1 rounded-xs opacity-90 animate-bounce ${piece.color} ${piece.size}`}
              />
            ))}
          </div>
        )}

        <div className="relative flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${config.iconBg}`}>
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${config.badgeStyle}`}>
                {popup.stage === 'OFFER' && <Sparkles className="h-2.5 w-2.5" />}
                {config.badge}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 rounded-lg transition-colors cursor-pointer"
            aria-label="Dismiss notification"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative space-y-1">
          <h4 className="font-bold text-sm text-slate-900 leading-snug">
            {config.title}
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            {config.body}
          </p>
        </div>

        <div className="relative flex items-center justify-between gap-2 pt-0.5">
          {config.ctaLabel ? (
            <Link
              href="/interview"
              onClick={handlePracticeClick}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors flex-1 ${config.ctaStyle}`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{config.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors flex-1 bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
            >
              <PartyPopper className="h-3.5 w-3.5" />
              <span>Awesome, Thanks!</span>
            </button>
          )}

          {config.ctaLabel && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
