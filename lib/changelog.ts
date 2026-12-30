export type ChangelogCategory = 'feature' | 'improvement' | 'fix';
export type ChangelogSource = 'feedback' | 'roadmap';

export interface ChangelogItem {
  id: string;
  title: string;
  description: string;
  source: ChangelogSource;
  category: ChangelogCategory;
  feedbackQuote?: string; // Verbatim quote of the user feedback that inspired this change
  userCredit?: string;   // Label like "Candidate Feedback", "User Suggestion"
  tags?: string[];
}

export interface Release {
  version: string;
  stage?: string;
  releaseDate: string;
  title: string;
  summary: string;
  isLatest?: boolean;
  items: ChangelogItem[];
}

export const STORAGE_KEY_LAST_VIEWED_CHANGELOG = 'ascent_last_viewed_changelog_version';

export const CHANGELOG_RELEASES: Release[] = [
  {
    version: '0.2.12',
    stage: 'BETA',
    releaseDate: 'Dec 30, 2026',
    title: 'Stage Encouragement & Offer Celebration Pop-ups on Job Tracker',
    summary: 'Job hunting can be emotionally draining, so moving an application to Interviewing, Rejected, or Offer now displays a supportive pop-up — with tailored encouragement, a one-click link to Interview Prep (pre-selecting that role), and a confetti celebration for offers.',
    isLatest: true,
    items: [
      {
        id: 'tracker-stage-support-popup',
        title: 'Encouraging Pop-ups for Interviewing & Rejection Stages',
        description: 'Added a dismissible bottom-right pop-up whenever you move or add an application in the Interviewing or Rejected stage on Job Tracker. Copy adapts to whether you reached the interview stage, and includes a direct link to Interview Prep that automatically pre-selects the linked tailored CV.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'Job hunting can be tough, especially after a rejection. A small pop-up at key stages could help: some encouragement and a link to interview practice when interviewing or rejected, and a little celebration for an offer.',
        userCredit: 'User Feedback',
        tags: ['Job Tracker', 'Interview Prep', 'UX']
      },
      {
        id: 'tracker-offer-celebration',
        title: 'Offer Received Celebration Pop-up',
        description: 'Moving an application to Offer triggers a celebratory card with confetti animation to recognize your milestone.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'and a little celebration for an offer.',
        userCredit: 'User Feedback',
        tags: ['Job Tracker', 'Delight', 'UX']
      }
    ]
  },
  {
    version: '0.2.11',
    stage: 'BETA',
    releaseDate: 'Dec 28, 2026',
    title: 'Report-Style Layout on Tailoring & ATS Scorecard',
    summary: 'Redesigned Tailoring & ATS results from 5 dense tabs and duplicate buttons into a calm, scannable 5-section report — key points first, details expandable — starting with the ATS Score and ending with the Tailored CV.',
    items: [
      {
        id: 'tailor-report-layout',
        title: 'Key-Points-First Report Layout with Expandable Details',
        description: 'Replaced the cluttered 5-tab interface with a structured vertical report in a clear reading order: (1) ATS Score, (2) Coach Evaluation, (3) JD Deflator, (4) Pivot Translator, and (5) Tailored CV. Each section leads with scores and takeaways up front, with full breakdowns expandable on demand plus an Expand all / Collapse all toggle.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'This page has a lot of text and buttons, and I felt a little lost. A report layout could help: key points first, details expandable. I’d also put the ATS score first (people like to see a score first), then coach evaluation, then Job Deflator and Pivot Translator, with the tailored CV at the end.',
        userCredit: 'User Feedback',
        tags: ['Tailoring & ATS', 'UX', 'Layout']
      },
      {
        id: 'tailor-decluttered-actions',
        title: 'Consolidated Duplicate Action Buttons',
        description: 'Removed duplicate Apply, Copy markdown, Save as PDF, and Start fresh buttons across the header, launchpad banner, and form footer. Apply, Mark Applied, and Start fresh live in the report header, while Copy markdown and Save as PDF sit right with the Tailored CV.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'This page has a lot of text and buttons, and I felt a little lost.',
        userCredit: 'User Feedback',
        tags: ['Tailoring & ATS', 'UI', 'Polish']
      }
    ]
  },
  {
    version: '0.2.10',
    stage: 'BETA',
    releaseDate: 'Dec 28, 2026',
    title: 'Auto-Save on Tailoring & ATS Scorecard',
    summary: 'Eliminated the risk of losing work when bouncing between Smart Job Radar and Tailoring: every tailored CV now auto-saves immediately to History and the Job Tracker, replacing the redundant manual Save buttons with a calm Auto-saved indicator.',
    items: [
      {
        id: 'tailor-auto-save-history-tracker',
        title: 'Automatic Saving to History & Job Tracker',
        description: 'Tailored CVs are now auto-saved to both your History and Job Tracker (as Draft) the moment generation finishes, and stay in sync if you edit the title, company, or application link. Returning from Smart Job Radar with a new role also archives any previous draft first so work is never lost.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'When I went back to Radar, my work on this page was easy to lose. Auto-save might be easier than the two save buttons.',
        userCredit: 'User Feedback',
        tags: ['Tailoring & ATS', 'Auto-Save', 'UX']
      },
      {
        id: 'tailor-remove-redundant-save-buttons',
        title: 'Simplified Toolbar Without Duplicate Save Buttons',
        description: 'Removed the redundant manual Save Tailored CV / Save CV buttons and the amber unsaved-changes banner, leaving a single Auto-saved to History & Tracker badge alongside Copy markdown, Save as PDF, and Start fresh.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'Auto-save might be easier than the two save buttons.',
        userCredit: 'User Feedback',
        tags: ['Tailoring & ATS', 'UI', 'Polish']
      }
    ]
  },
  {
    version: '0.2.9',
    stage: 'BETA',
    releaseDate: 'Dec 28, 2026',
    title: 'Saved Jobs & Direct Pull into CV Tailoring',
    summary: 'Built directly from user feedback requesting LinkedIn-style job bookmarking: you can now save roles on Smart Job Radar to revisit later, view them in a dedicated Saved Jobs tab, and pull any saved job straight into Tailoring with zero copy-pasting.',
    items: [
      {
        id: 'radar-saved-jobs-tab',
        title: 'Save Jobs on Smart Job Radar (LinkedIn-Style Bookmarks)',
        description: 'Added a Save / Saved toggle button to every job card and a dedicated Saved Jobs tab on Smart Job Radar. Bookmarked roles persist locally in your browser (surviving new searches and Radar cache clears), include a saved date, and let you revisit or tailor anytime.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'Save jobs. So I can come back later, like on LinkedIn. Saved jobs could also be pulled straight into the Tailoring step, so there’s no need to copy and paste the job description.',
        userCredit: 'User Feedback',
        tags: ['Smart Job Radar', 'Bookmarks', 'UX']
      },
      {
        id: 'tailor-pull-saved-jobs',
        title: 'Pull Saved Jobs Straight into Tailoring & ATS Scorecard',
        description: 'Added a "Pull from Saved Jobs" picker inside the Target Job Details form on Tailoring. Selecting a saved role instantly pre-fills the job title, company, application link, and full job description so you never need to copy and paste.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'Saved jobs could also be pulled straight into the Tailoring step, so there’s no need to copy and paste the job description.',
        userCredit: 'User Feedback',
        tags: ['Tailoring & ATS', 'Smart Job Radar', 'Workflow']
      },
      {
        id: 'storage-manager-saved-jobs',
        title: 'Dedicated Saved Jobs Category in Storage Manager',
        description: 'Saved Jobs now appears as its own category in Data & Storage Manager so clearing your Job Radar search cache never removes your bookmarked roles.',
        source: 'roadmap',
        category: 'improvement',
        tags: ['Privacy', 'Storage Manager']
      }
    ]
  },
  {
    version: '0.2.8',
    stage: 'BETA',
    releaseDate: 'Dec 28, 2026',
    title: 'Encouraging CV Feedback Order & Cleaner Workspace UI',
    summary: 'Based on user feedback, CV diagnosis now leads with your strengths before highlighting gaps, the Privacy First notice sits cleanly on a single line on desktop, and Smart Job Radar has been decluttered by removing preset Quick Roles.',
    items: [
      {
        id: 'cv-strengths-before-gaps',
        title: 'Foundational Strengths Shown Before Gaps in CV Feedback',
        description: 'Reordered the Clinical CV Diagnosis layout on CV Workspace so "Foundational Strengths Detected" appears right above "Top 3 Critical Issues & Prescriptions" — starting feedback on what you are already doing well before walking through improvements.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'In the CV feedback, maybe show what’s done well first, then the gaps. It feels more encouraging.',
        userCredit: 'User Feedback',
        tags: ['CV Workspace', 'UX', 'Feedback']
      },
      {
        id: 'cv-privacy-banner-single-line',
        title: 'Single-Line Privacy First Banner on Desktop',
        description: 'Adjusted the width and vertical alignment of the Privacy First notice in CV Workspace so it displays cleanly on one line on desktop screens while still wrapping gracefully on narrow viewports.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: '“Privacy First” would look neater on one line.',
        userCredit: 'User Feedback',
        tags: ['CV Workspace', 'UI', 'Polish']
      },
      {
        id: 'radar-remove-quick-roles',
        title: 'Decluttered Smart Job Radar by Removing Quick Roles',
        description: 'Removed the preset Quick Roles chips from the search bar and empty state on Smart Job Radar, keeping the focus on your target role search and Auto-Scan with My CV. Moved the Remote / Flexible only toggle neatly into the filters row.',
        source: 'roadmap',
        category: 'improvement',
        tags: ['Smart Job Radar', 'UX']
      }
    ]
  },
  {
    version: '0.2.7',
    stage: 'BETA',
    releaseDate: 'Dec 3, 2026',
    title: 'Experience Level & Employment Type Filters on Smart Job Radar',
    summary: 'Inspired directly by user feedback requesting LinkedIn-style filtering to exclude internships and contract roles, Smart Job Radar now supports multi-select Experience Level and Employment Type filters with accurate role classification.',
    items: [
      {
        id: 'radar-experience-employment-filters',
        title: 'LinkedIn-Style Experience Level & Employment Type Filters',
        description: 'Added multi-select Experience Level pills (Entry-level, Senior, Manager, Director, Executive) and Employment Type pills (Full-time, Part-time, Contract, Internship) on Smart Job Radar. Internships and contract postings are accurately detected from titles, descriptions, and schedules so filtering for Full-time or Senior+ roles cleanly hides intern and contract listings.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'Experience level and Employment type filters. These are the filters I use most on LinkedIn: Entry-level, Senior, Manager, Director, Executive. When I searched “AI product”, I got intern roles, and I’d also filter out contract jobs.',
        userCredit: 'User Feedback',
        tags: ['Smart Job Radar', 'Filters', 'UX']
      }
    ]
  },
  {
    version: '0.2.6',
    stage: 'BETA',
    releaseDate: 'Dec 3, 2026',
    title: 'Concise Key Points on Smart Job Radar',
    summary: 'Responding to user feedback about multi-screen job descriptions on Smart Job Radar, job cards now distill postings into concise, scannable key points with a direct link to the original posting for full details — while still sending the complete job description to CV Tailoring.',
    items: [
      {
        id: 'radar-concise-key-points',
        title: 'Scannable Key Points Instead of Multi-Screen Job Descriptions',
        description: 'Smart Job Radar cards now display up to 4 concise bullet points highlighting core role responsibilities and requirements instead of expanding lengthy multi-screen walls of text. Includes a direct link to view the original job posting for full details, while keeping the full job description intact behind the scenes when tailoring your CV.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'Shorter job descriptions. Some are longer than one screen. Maybe show the key points, and link to the original post for details.',
        userCredit: 'User Feedback',
        tags: ['Smart Job Radar', 'UX', 'Readability']
      }
    ]
  },
  {
    version: '0.2.5',
    stage: 'BETA',
    releaseDate: 'Nov 29, 2026',
    title: 'Privacy Transparency & Security Hardening',
    summary: 'Shipped directly from user feedback: the Privacy FAQ now candidly documents browser-storage trade-offs, overclaiming "zero" terminology was replaced with accurate wording, and the PDF export pipeline was hardened against cross-site scripting.',
    items: [
      {
        id: 'privacy-faq-storage-limitations',
        title: 'Transparent Privacy FAQ: Browser Storage Trade-Offs',
        description: 'The FAQ now documents the honest limitations of localStorage: same-origin scripts (including a theoretical XSS flaw) can read saved data, shared computers can access your browser profile, data persists by design, and clearing browser data means there is no server backup. Includes a reference to the OWASP HTML5 Security Cheat Sheet.',
        source: 'feedback',
        category: 'fix',
        feedbackQuote: 'OWASP specifically advises against storing sensitive information in local storage without appropriate consideration of these risks.',
        userCredit: 'User Feedback',
        tags: ['Privacy', 'FAQ', 'Security']
      },
      {
        id: 'pdf-export-xss-hardening',
        title: 'Hardened PDF Export Against XSS',
        description: 'The tailored-CV print/export pipeline now escapes quotes to prevent HTML attribute breakout and allow-lists link schemes (http/https/mailto), so javascript: or data: URLs can never be emitted as clickable anchors.',
        source: 'feedback',
        category: 'fix',
        feedbackQuote: 'If a cross-site scripting (XSS) vulnerability or compromised same-origin script exists, locally stored information could potentially be exposed.',
        userCredit: 'User Feedback',
        tags: ['Security', 'PDF Export']
      },
      {
        id: 'privacy-terminology-accuracy',
        title: 'Accurate Privacy Terminology',
        description: 'Replaced overclaiming "zero-footprint" and "no trace on external servers" phrasing with precise language: an account-free, browser-local architecture where readable CV text is transmitted to Gemini for AI processing.',
        source: 'feedback',
        category: 'fix',
        feedbackQuote: 'Zero-knowledge architecture is an inaccurate description.',
        userCredit: 'User Feedback',
        tags: ['Privacy', 'Terminology']
      }
    ]
  },
  {
    version: '0.2.4',
    stage: 'BETA',
    releaseDate: 'Nov 29, 2026',
    title: 'AI One-Way Video Screener for Interview Prep',
    summary: 'Directly addressing user feedback to add AI interview practice, this release introduces a full AI One-Way Video Screener simulator with timed prep and answer phases, live speech-to-text transcription, NLP-based STAR audit, webcam viewfinder, and a strategy tips playbook — all privacy-first with no video ever leaving your browser.',
    items: [
      {
        id: 'ai-screener-mode',
        title: 'AI One-Way Video Screener Mode',
        description: 'A new "AI Screener" mode in Interview Prep simulates automated one-way video screening used in real hiring pipelines. Candidates record answers to timed questions with no live human interviewer, mirroring the format used by modern AI screening tools. The experience covers question presentation, webcam viewfinder, prep timer, answer recording, and instant AI-powered transcript feedback.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'Interview Prep: add a module on handling AI interviews (mock practice, feedback, tips).',
        userCredit: 'User Feedback',
        tags: ['Interview Prep', 'AI Screener', 'Mock Practice']
      },
      {
        id: 'screener-timers',
        title: '30s Prep + 120s Hard-Cutoff Answer Timer',
        description: 'Replicates real AI screener time pressure: a 30-second structured thinking phase (use this to outline Situation, Action, Result) followed by a 120-second hard answer cutoff that auto-submits the transcript — just like real tools do. The timer changes color as time runs low to build authentic pressure tolerance.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview Prep', 'AI Screener', 'Timer']
      },
      {
        id: 'screener-camera-privacy',
        title: 'Privacy-First Local Camera Viewfinder',
        description: 'A live webcam mirror helps candidates practice on-camera presence and eye-line. The feed is rendered entirely in-browser: no video is recorded, stored to disk, or sent to any server or AI model. Gracefully degrades to text-only mode if camera permission is denied.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview Prep', 'Privacy', 'Webcam']
      },
      {
        id: 'screener-speech-to-text',
        title: 'Live Speech-to-Text Transcript via Web Speech API',
        description: 'Answers are transcribed in real-time using the browser\'s Web Speech API. The live transcript is editable, so candidates can correct mishearings before submitting. A typed fallback is always available — important for Firefox users where speech recognition may be disabled by default.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview Prep', 'Speech Recognition', 'Accessibility']
      },
      {
        id: 'screener-nlp-audit',
        title: 'AI Screener Algorithm Pass Audit',
        description: 'After submission, Gemini evaluates the transcript against the same signals real AI screening engines use: STAR signposting score, measurable metrics density, role keyword and competency frequency, and pacing/filler word rate. Returns a pass probability and prioritized coaching feedback — all based solely on transcript text.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview Prep', 'NLP', 'STAR', 'Feedback']
      },
      {
        id: 'screener-tips-playbook',
        title: 'AI Screener Strategy & Tips Playbook',
        description: 'An expandable tips accordion inside the simulator teaches candidates how AI screeners actually score responses: STAR structure, metric inclusion, keyword density, and pacing. Helps candidates understand what the algorithm is looking for before they practice.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview Prep', 'Tips', 'Strategy']
      }
    ]
  },
  {
    version: '0.2.3',
    stage: 'BETA',
    releaseDate: 'Nov 28, 2026',
    title: 'Clinical CV Diagnosis & Baseline ATS Health Score',
    summary: 'Introducing a comprehensive "Doctor\'s Visit" CV diagnosis before targeting roles, deterministic baseline ATS scoring across 4 methodology pillars, and continuous score boost tracking in Tailoring.',
    items: [
      {
        id: 'cv-clinical-diagnosis',
        title: 'Doctor\'s Visit Clinical CV Diagnosis & Overall Verdict',
        description: 'Uploaded master resumes now receive an immediate clinical health check before any target roles are chosen. Delivers a candid 1–2 sentence doctor verdict, live metric bullet ratio (e.g. 42% quantified vs benchmark 60%+), foundational strengths, and prioritized prescriptions with clear severity tags (Critical Fix, Priority Action, Recommended Action).',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'CV Workspace: give a diagnosis first, like a doctor\'s visit (overall verdict, top 3 issues). Also show my current ATS score as a baseline, so I can see the change after tailoring.',
        userCredit: 'User Feedback',
        tags: ['CV Workspace', 'ATS Health', 'Diagnosis']
      },
      {
        id: 'cv-scoring-methodology-pillars',
        title: '4 Diagnostic Pillars Methodology Modal',
        description: 'Complete transparency into how ATS health is calculated across 4 foundational pillars: Quantified Impact (35%), Action Verbs & Executive Phrasing (25%), ATS Structure & Parsability (20%), and Competency & Seniority Signal Depth (20%). Includes candidate-specific score breakdowns and actionable ATS rubrics.',
        source: 'roadmap',
        category: 'feature',
        tags: ['ATS Methodology', 'Transparency', 'Scoring']
      },
      {
        id: 'tailor-baseline-ats-boost',
        title: 'Baseline-to-Tailored ATS Score Progression',
        description: 'The Tailoring ATS Scorecard now displays a 3-score progression: Master CV Baseline Health → Original Job Match → Optimized Fit (+X% boost), allowing candidates to clearly visualize the exact score lift achieved after role-specific tailoring.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'Also show my current ATS score as a baseline, so I can see the change after tailoring.',
        userCredit: 'User Feedback',
        tags: ['Tailoring', 'ATS Scorecard', 'Analytics']
      },
      {
        id: 'deterministic-scoring-and-clarity',
        title: 'Deterministic Score Stability & Clear Action Terminology',
        description: 'Engineered a deterministic text-parsing engine ensuring that clicking "Re-diagnose" maintains consistent baseline scores without AI sampling variance. Replaced confusing medical shorthand ("Rx") with clear, standard action labels (Critical Fix, Priority Action, Recommended Action).',
        source: 'roadmap',
        category: 'improvement',
        tags: ['UX', 'Consistency', 'Scoring Engine']
      }
    ]
  },
  {
    version: '0.2.2',
    stage: 'BETA',
    releaseDate: 'Nov 26, 2026',
    title: 'User-Driven Safety & Multi-Portal Radar Expansion',
    summary: 'Directly addressing user feedback with active session auto-save on Tailor, persistent CV draft safety, and regional job aggregator sourcing.',
    items: [
      {
        id: 'tailor-autosave-draft',
        title: 'Active Session Auto-Save & Visible Save Action',
        description: 'Target job titles, descriptions, and AI-tailored CV results are now continuously persisted to local storage across page switches. Added visible "Save Tailored CV" buttons in the header, action bar, and CV preview, with unsaved changes warning banners and navigation guards.',
        source: 'feedback',
        category: 'improvement',
        feedbackQuote: 'Tailor page: make saving clearer. I lose my work when switching pages. A visible Save button and an unsaved-changes warning would help.',
        userCredit: 'User Feedback',
        tags: ['Tailoring', 'Data Safety', 'UX']
      },
      {
        id: 'radar-multi-portal-sourcing',
        title: 'Expanded Job Radar Sourcing (JobStreet, eFinancialCareers, MyCareersFuture)',
        description: 'Smart Job Radar now executes parallel targeted queries across JobStreet, eFinancialCareers, and MyCareersFuture alongside LinkedIn and Indeed. Postings are automatically deduplicated by title and employer with regional Singapore geo-locale hints.',
        source: 'feedback',
        category: 'feature',
        feedbackQuote: 'The aggregator feature across different job portals is useful. See if can include other popular job portals like JobStreet, efinancialcareers, MyCareersFuture',
        userCredit: 'User Feedback',
        tags: ['Job Radar', 'Aggregator', 'Singapore']
      },
      {
        id: 'transparent-changelog',
        title: 'Interactive Changelog with Community Feedback Attribution',
        description: 'Added a public changelog tracking product updates, specifically highlighting features shipped directly from user suggestions to show how candidate input shapes Ascent.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Platform', 'Community']
      }
    ]
  },
  {
    version: '0.2.1',
    stage: 'BETA',
    releaseDate: 'Nov 24, 2026',
    title: 'Scan First, Score After & Guardrail Defensibility',
    summary: 'Restructured the candidate onboarding journey around market exploration, client-side PDF extraction, and interview defensibility.',
    items: [
      {
        id: 'radar-scan-first-flow',
        title: 'Scan First, Score After (Radar Starting Point)',
        description: 'Candidates can now explore live market opportunities immediately without uploading a CV first. Clicking "Score with My CV" opens an in-place modal to calculate fit scores dynamically without leaving the search.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Radar', 'Onboarding', 'UX']
      },
      {
        id: 'client-pdf-extraction',
        title: 'Zero-Storage Client-Side PDF Extraction',
        description: 'Extracted PDF.js loader into a shared client-side utility for instant drag-and-drop parsing without uploading sensitive PDF files to external servers.',
        source: 'roadmap',
        category: 'improvement',
        tags: ['Privacy', 'PDF', 'Performance']
      },
      {
        id: 'anti-inflation-prompts',
        title: 'Interview Defensibility & Anti-Inflation Guardrails',
        description: 'Updated tailoring AI models with strict defensibility rules: preventing exaggerated metrics and grounding all tailored achievements in realistic, interview-ready phrasing.',
        source: 'roadmap',
        category: 'improvement',
        tags: ['Tailoring', 'AI Guardrails']
      }
    ]
  },
  {
    version: '0.2.0',
    stage: 'BETA',
    releaseDate: 'Nov 18, 2026',
    title: 'Foundational AI Career Suite',
    summary: 'The initial beta release of Ascent providing mid-career candidates with a privacy-first, local-only career acceleration platform.',
    items: [
      {
        id: 'smart-job-radar-core',
        title: 'Smart Job Radar with Google Jobs Aggregation',
        description: 'Aggregates live opportunities with real-time keyword relevance matching and fit score previews.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Radar']
      },
      {
        id: 'tailor-jd-deflator',
        title: 'Context-Aware CV Tailoring & JD Deflator',
        description: 'Breaks down job descriptions into recruiter must-haves vs. good-to-haves and restructures bullet points for maximum ATS alignment.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Tailoring', 'ATS']
      },
      {
        id: 'mock-interview-prep',
        title: 'Interactive Mock Interview Room',
        description: 'Generates targeted behavioral and situational interview questions with instant AI scoring and rubric breakdowns.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Interview']
      },
      {
        id: 'local-tracker-pipeline',
        title: '100% Local Application Pipeline & Data Manager',
        description: 'Full Kanban application tracking and data management with 100% browser-local storage, zero cloud tracking, and one-click data wipe.',
        source: 'roadmap',
        category: 'feature',
        tags: ['Privacy', 'Tracker']
      }
    ]
  }
];

export function getLatestRelease(): Release {
  return CHANGELOG_RELEASES[0];
}

export function hasUnreadChangelog(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastViewed = localStorage.getItem(STORAGE_KEY_LAST_VIEWED_CHANGELOG);
    const latest = getLatestRelease().version;
    return lastViewed !== latest;
  } catch {
    return false;
  }
}

export function markChangelogAsRead(): void {
  if (typeof window === 'undefined') return;
  try {
    const latest = getLatestRelease().version;
    localStorage.setItem(STORAGE_KEY_LAST_VIEWED_CHANGELOG, latest);
    window.dispatchEvent(new Event('ascent-changelog-read'));
  } catch {}
}
