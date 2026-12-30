'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Sparkles, 
  MessageSquare, 
  Kanban, 
  ChevronsUp,
  ArrowRight,
  TrendingUp,
  Clock,
  Briefcase,
  AlertCircle,
  Radar,
  Quote,
  User
} from 'lucide-react';
import { TESTIMONIALS } from '@/lib/testimonials';

export default function Home() {
  const [stats, setStats] = useState({
    hasResume: false,
    resumeName: '',
    tailoredCount: 0,
    applicationsCount: 0
  });

  useEffect(() => {
    // Read stats from localStorage
    const resumeText = localStorage.getItem('ascent_master_resume');
    const resumeName = localStorage.getItem('ascent_resume_name') || 'cv.pdf';
    
    let tailoredCount = 0;
    try {
      const tailored = JSON.parse(localStorage.getItem('ascent_tailored_resumes') || '[]');
      tailoredCount = tailored.length;
    } catch {}

    let applicationsCount = 0;
    try {
      const apps = JSON.parse(localStorage.getItem('ascent_applications') || '[]');
      applicationsCount = apps.length;
    } catch {}

    setStats({
      hasResume: !!resumeText,
      resumeName: resumeName,
      tailoredCount,
      applicationsCount
    });
  }, []);

  return (
    <div className="max-w-6xl w-full mx-auto space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-8 shadow-md relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
          <ChevronsUp className="h-64 w-64 text-indigo-400" />
        </div>
        <div className="max-w-2xl space-y-4">
          <span className="px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
            Mid-Career Career Accelerator
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Land your next transition with Ascent.
          </h2>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Start by scanning active market opportunities on Radar, or upload your CV to score match alignment, tailor ATS-ready resumes, and run AI mock interviews.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/radar"
              className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Radar className="h-4 w-4" />
              <span>Scan Radar First</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/cv"
              className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              <span>Upload CV</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Privacy Alert Info Box */}
      <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl flex items-start justify-between gap-3.5 text-sm text-indigo-700 max-w-3xl flex-wrap sm:flex-nowrap">
        <div className="flex items-start gap-3.5">
          <AlertCircle className="h-5 w-5 text-indigo-500 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Privacy First:</span> All session data is kept strictly inside your browser&apos;s local storage—we never store any of your files or personal data on our servers.
          </div>
        </div>
        <Link 
          href="/faq"
          className="text-xs font-bold text-indigo-600 hover:text-indigo-900 underline whitespace-nowrap self-center sm:self-auto flex-shrink-0"
        >
          Privacy & AI FAQ →
        </Link>
      </div>

      {/* Quick Stats / Session Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-lg bg-indigo-55 flex items-center justify-center text-indigo-600">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Master CV</p>
            <p className="text-lg font-bold text-slate-800">
              {stats.hasResume ? stats.resumeName : 'Not Uploaded'}
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Tailored CVs</p>
            <p className="text-lg font-bold text-slate-800">{stats.tailoredCount} versions</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-lg bg-sky-50 flex items-center justify-center text-sky-700">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Applications Tracked</p>
            <p className="text-lg font-bold text-slate-800">{stats.applicationsCount} active</p>
          </div>
        </div>
      </div>

      {/* Main Feature Cards */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-800 px-1">Jump Right In</h3>
        <div className="flex flex-col gap-4">
          {/* Card 1: Smart Job Radar */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 flex-shrink-0 mt-1">
                <Radar className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-bold text-slate-800">1. Smart Job Radar</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">Start Here</span>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  Scan active job postings across LinkedIn, Indeed, Greenhouse, and Google Jobs without needing a CV first. When ready, score your match in 1 click and tailor your resume.
                </p>
              </div>
            </div>
            <Link 
              href="/radar" 
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group-hover:gap-3 flex-shrink-0 self-end sm:self-center"
            >
              <span>Scan Radar</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 2: CV Workspace */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 flex-shrink-0 mt-1">
                <FileText className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-800">2. CV Workspace</h4>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  Upload your master PDF/Word CV. We&apos;ll parse the content locally in your browser so it&apos;s ready for real-time tailoring. You can preview and edit the raw text at any time.
                </p>
              </div>
            </div>
            <Link 
              href="/cv" 
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group-hover:gap-3 flex-shrink-0 self-end sm:self-center"
            >
              <span>Go to Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 3: CV Tailoring & ATS */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0 mt-1">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-800">3. Tailor & ATS Scorecard</h4>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  Enter a target job description. Our AI will automatically rewrite experience achievements, perform a keyword gap analysis, and output an ATS-optimized CV.
                </p>
              </div>
            </div>
            <Link 
              href="/tailor" 
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group-hover:gap-3 flex-shrink-0 self-end sm:self-center"
            >
              <span>Start Tailoring</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 4: Interview Prep */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 flex-shrink-0 mt-1">
                <MessageSquare className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-800">4. Mock Interview Simulator</h4>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  Practice answering customized behavioral and domain-specific questions tailored to your target role. Get immediate feedback, scores, and improved answers.
                </p>
              </div>
            </div>
            <Link 
              href="/interview" 
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group-hover:gap-3 flex-shrink-0 self-end sm:self-center"
            >
              <span>Enter Prep Room</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Card 5: Job Tracker */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 group">
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 flex-shrink-0 mt-1">
                <Kanban className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-slate-800">5. Application Tracker</h4>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  Organize your job search. Keep track of which CV versions you sent to each position and manage interview stages with a simple Kanban pipeline.
                </p>
              </div>
            </div>
            <Link 
              href="/tracker" 
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors group-hover:gap-3 flex-shrink-0 self-end sm:self-center"
            >
              <span>View Pipeline</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="space-y-4 pt-2 pb-4">
        <div className="flex items-center justify-between gap-4 px-1 flex-wrap">
          <h3 className="text-lg font-bold text-slate-800">What Job Seekers Say</h3>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('ascent-open-feedback'))}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-900 underline cursor-pointer whitespace-nowrap"
          >
            Share your feedback →
          </button>
        </div>

        <div className="space-y-4">
          {TESTIMONIALS.filter((item) => item.featured).map((item) => (
            <div
              key={item.id}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4"
            >
              <Quote className="h-5 w-5 text-indigo-500 flex-shrink-0" aria-hidden="true" />
              <blockquote className="text-base text-slate-700 leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <div className="flex items-center gap-3 pt-1">
                <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 flex-shrink-0">
                  {item.initials ? (
                    <span className="text-xs font-bold">{item.initials}</span>
                  ) : (
                    <User className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <span className="text-sm font-bold text-slate-800">{item.author}</span>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TESTIMONIALS.filter((item) => !item.featured).map((item) => (
              <div
                key={item.id}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <Quote className="h-4 w-4 text-indigo-500 flex-shrink-0" aria-hidden="true" />
                  <blockquote className="text-sm text-slate-700 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 flex-shrink-0">
                    {item.initials ? (
                      <span className="text-xs font-bold">{item.initials}</span>
                    ) : (
                      <User className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-slate-800">{item.author}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
