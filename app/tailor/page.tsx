'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  FileText, 
  Percent, 
  Check, 
  AlertTriangle, 
  BookOpen, 
  CheckCircle, 
  TrendingUp, 
  Copy, 
  ChevronRight, 
  RefreshCw, 
  FolderPlus, 
  MessageSquare, 
  Trash2, 
  Target, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Zap, 
  Lightbulb, 
  Info, 
  HelpCircle, 
  ChevronDown, 
  Building2, 
  ArrowUpDown, 
  ShieldAlert, 
  ExternalLink, 
  ArrowLeft, 
  Send, 
  RotateCcw,
  Upload,
  Bookmark
} from 'lucide-react';
import QuickUploadModal from '@/components/QuickUploadModal';
import {
  readSavedJobs,
  SAVED_JOBS_UPDATED_EVENT,
  type SavedJob,
} from '@/lib/saved-jobs';

interface TransferableSkill {
  original: string;
  tailored: string;
  explanation: string;
}

interface AtsAnalysis {
  beforeScore: number;
  afterScore: number;
  matchingKeywords: string[];
  missingKeywords: string[];
  learningActions: string[];
  transferableSkills: TransferableSkill[];
}

interface CoachFeedback {
  alignmentScore: number;
  strengths?: string[] | string;
  gaps?: string[] | string;
  suggestions?: string[] | string;
  feedbackText?: string;
}

interface JdMustHave {
  skill: string;
  matched: boolean;
  recruiterRationale: string;
  candidateEvidence: string;
}

interface JdGoodToHave {
  skill: string;
  matched: boolean;
  recruiterRationale: string;
  substituteAdvice: string;
}

interface JdDeflator {
  verdict: string;
  mustHavesMatchRate: number;
  goodToHavesMatchRate: number;
  mustHaves: JdMustHave[];
  goodToHaves: JdGoodToHave[];
}

interface TailorResponse {
  id?: string;
  tailoredResume: string;
  atsAnalysis: AtsAnalysis;
  coachFeedback: CoachFeedback;
  jdDeflator?: JdDeflator;
  applyUrl?: string;
}

// Renders either a JSON array or parses a legacy/concatenated bulleted string
// dynamically, ensuring each point is on its own separate bulleted line.
const renderBulletPoints = (items: string[] | string | undefined, defaultMsg: string) => {
  if (!items) return <p className="text-sm text-slate-500 italic">{defaultMsg}</p>;
  
  if (Array.isArray(items)) {
    return (
      <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
        {items.map((item, idx) => {
          const cleanItem = item.replace(/^-\s*/, '').trim();
          return cleanItem ? <li key={idx}>{cleanItem}</li> : null;
        })}
      </ul>
    );
  }
  
  // Fallback: Split on newlines OR on hyphens that follow a word and period (e.g. "expertise.- Direct" -> "expertise", "- Direct")
  const points = items
    .split(/(?:\r?\n|(?<=\w)\.-)/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  return (
    <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
      {points.map((point, idx) => {
        let cleanPoint = point.replace(/^-\s*/, '').trim();
        if (cleanPoint.startsWith('.')) {
          cleanPoint = cleanPoint.slice(1).trim();
        }
        return cleanPoint ? <li key={idx}>{cleanPoint}</li> : null;
      })}
    </ul>
  );
};

const getBulletItems = (items: string[] | string | undefined): string[] => {
  if (!items) return [];
  if (Array.isArray(items)) {
    return items.map((item) => item.replace(/^-\s*/, '').trim()).filter(Boolean);
  }
  return items
    .split(/(?:\r?\n|(?<=\w)\.-)/)
    .map((point) => point.replace(/^-\s*/, '').replace(/^\./, '').trim())
    .filter(Boolean);
};

// Converts standard Markdown of the Tailored CV into print-friendly HTML styling
const convertMarkdownToHtml = (markdown: string): string => {
  let html = markdown;

  // Escape HTML special characters to prevent cross-site scripting. Quotes are
  // included so generated attributes (e.g. href="...") cannot be broken out of.
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  // 1. Headers
  html = html.replace(/^# (.*?)$/gm, '<h1 style="font-size: 18pt; font-weight: bold; border-bottom: 2px solid #334155; padding-bottom: 5px; margin-top: 0px; margin-bottom: 8px; color: #1e293b; text-align: center; font-family: \'Georgia\', serif;">$1</h1>');
  html = html.replace(/^## (.*?)$/gm, '<h2 style="font-size: 11.5pt; font-weight: bold; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; margin-top: 16px; margin-bottom: 8px; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; page-break-after: avoid; break-after: avoid;">$1</h2>');
  html = html.replace(/^### (.*?)$/gm, '<h3 style="font-size: 10pt; font-weight: bold; margin-top: 10px; margin-bottom: 4px; color: #334155; display: flex; justify-content: space-between; page-break-after: avoid; break-after: avoid;">$1</h3>');

  // 2. Bold text
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight: bold; color: #0f172a;">$1</strong>');

  // 3. Links - allow-list safe schemes so javascript:/data: URLs are never
  // emitted as anchors; unsafe ones fall back to plain text
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, (_match, label: string, rawUrl: string) => {
    const url = rawUrl.trim();
    if (/^(https?:\/\/|mailto:)/i.test(url)) {
      return `<a href="${url}" style="color: #2563eb; text-decoration: none; border-bottom: 1px dashed #2563eb;">${label}</a>`;
    }
    return label;
  });

  // 4. Bullet points - match list items first
  html = html.replace(/^[\-\*]\s+(.*?)$/gm, '<li style="margin-bottom: 4px; line-height: 1.4; color: #334155; page-break-inside: avoid; break-inside: avoid;">$1</li>');
  
  // Wrap adjacent <li> tags inside <ul> containers
  html = html.replace(/(<li.*?>[\s\S]*?<\/li>\s*)+/g, (match) => {
    return `<ul style="list-style-type: disc; margin-top: 4px; margin-bottom: 8px; padding-left: 20px;">${match}</ul>`;
  });

  // 5. Paragraphs - clean wrapping of standard lines
  html = html.split('\n').map(line => {
    const trimmed = line.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') || trimmed.startsWith('<li') || trimmed.startsWith('<ol') || trimmed.startsWith('</ul')) {
      return line;
    }
    // Center aligned contact info sections
    if (trimmed.includes('|')) {
      return `<p style="margin-top: 4px; margin-bottom: 8px; line-height: 1.4; color: #475569; text-align: center; font-size: 9.5pt;">${line}</p>`;
    }
    return `<p style="margin-top: 4px; margin-bottom: 6px; line-height: 1.4; color: #334155;">${line}</p>`;
  }).join('\n');

  return html;
};

export default function TailorPage() {
  const [resumeText, setResumeText] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [fromRadar, setFromRadar] = useState(false);
  const [appliedState, setAppliedState] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [expandedSections, setExpandedSections] = useState({
    ats: false,
    coach: false,
    deflator: false,
    pivot: false,
    cv: false,
  });
  const [showExplainer, setShowExplainer] = useState(false);

  const toggleSection = (key: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExpanded = Object.values(expandedSections).every(Boolean);
  const toggleAllSections = () => {
    const next = !allExpanded;
    setExpandedSections({ ats: next, coach: next, deflator: next, pivot: next, cv: next });
  };
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  type HistorySortOption = 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
  const [historySortBy, setHistorySortBy] = useState<HistorySortOption>('date-desc');
  const [isQuickUploadOpen, setIsQuickUploadOpen] = useState(false);
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const [masterCvBaseline, setMasterCvBaseline] = useState<{ overallScore: number; rating: string } | null>(null);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loadedFromSaved, setLoadedFromSaved] = useState(false);

  const sortedHistoryList = [...historyList].sort((a, b) => {
    if (historySortBy === 'date-desc') {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    if (historySortBy === 'date-asc') {
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    }
    if (historySortBy === 'score-desc') {
      const scoreA = a.coachFeedback?.alignmentScore ?? a.atsAnalysis?.afterScore ?? 0;
      const scoreB = b.coachFeedback?.alignmentScore ?? b.atsAnalysis?.afterScore ?? 0;
      return scoreB - scoreA;
    }
    if (historySortBy === 'score-asc') {
      const scoreA = a.coachFeedback?.alignmentScore ?? a.atsAnalysis?.afterScore ?? 0;
      const scoreB = b.coachFeedback?.alignmentScore ?? b.atsAnalysis?.afterScore ?? 0;
      return scoreA - scoreB;
    }
    return 0;
  });

  const loadStoredTailorData = () => {
    const savedResume = localStorage.getItem('ascent_master_resume');
    setResumeText(savedResume || '');

    const list = JSON.parse(localStorage.getItem('ascent_tailored_resumes') || '[]');
    setHistoryList(list);

    setSavedJobs(readSavedJobs());

    try {
      const diagStr = localStorage.getItem('ascent_cv_diagnosis');
      if (diagStr) {
        const diag = JSON.parse(diagStr);
        if (typeof diag.overallScore === 'number') {
          setMasterCvBaseline({
            overallScore: diag.overallScore,
            rating: diag.rating || 'Baseline'
          });
        } else if (typeof diag.baselineScore === 'number') {
          setMasterCvBaseline({
            overallScore: diag.baselineScore,
            rating: diag.rating || 'Baseline'
          });
        }
      } else {
        setMasterCvBaseline(null);
      }
    } catch {
      setMasterCvBaseline(null);
    }
  };

  const persistTailoredRecord = (params: {
    resultData: TailorResponse;
    jobTitle: string;
    company: string;
    jobDescription: string;
    applyUrl: string;
    appliedState: boolean;
  }) => {
    const newId = params.resultData.id || crypto.randomUUID();
    const cleanedCompany = params.company.trim();
    const cleanedApplyUrl = params.applyUrl.trim() || undefined;
    const nowIso = new Date().toISOString();

    const tailoredList = JSON.parse(localStorage.getItem('ascent_tailored_resumes') || '[]');
    const existingIdx = tailoredList.findIndex((item: any) => item.id === newId);

    const savedItem = {
      id: newId,
      jobTitle: params.jobTitle,
      company: cleanedCompany,
      jobDescription: params.jobDescription,
      applyUrl: cleanedApplyUrl,
      tailoredResume: params.resultData.tailoredResume,
      atsAnalysis: params.resultData.atsAnalysis,
      coachFeedback: params.resultData.coachFeedback,
      jdDeflator: params.resultData.jdDeflator,
      createdAt: existingIdx !== -1 ? (tailoredList[existingIdx].createdAt || nowIso) : nowIso,
      updatedAt: nowIso
    };

    if (existingIdx !== -1) {
      tailoredList[existingIdx] = savedItem;
    } else {
      tailoredList.push(savedItem);
    }

    localStorage.setItem('ascent_tailored_resumes', JSON.stringify(tailoredList));
    setHistoryList(tailoredList);

    // Automatically create or update the linked entry in the Job Tracker
    const apps = JSON.parse(localStorage.getItem('ascent_applications') || '[]');
    const existingAppIdx = apps.findIndex((a: any) => a.tailoredResumeId === newId);

    if (existingAppIdx !== -1) {
      apps[existingAppIdx].jobTitle = params.jobTitle;
      apps[existingAppIdx].company = cleanedCompany || 'Not Provided';
      apps[existingAppIdx].applyUrl = cleanedApplyUrl;
      apps[existingAppIdx].updatedAt = nowIso;
    } else {
      apps.push({
        id: crypto.randomUUID(),
        jobTitle: params.jobTitle,
        company: cleanedCompany || 'Not Provided',
        status: params.appliedState ? 'APPLIED' : 'DRAFT',
        applyUrl: cleanedApplyUrl,
        tailoredResumeId: newId,
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }

    localStorage.setItem('ascent_applications', JSON.stringify(apps));

    return { id: newId, applyUrl: cleanedApplyUrl };
  };

  // Load master resume text, history, and active draft on mount
  useEffect(() => {
    loadStoredTailorData();

    // Check if imported from Smart Job Radar first
    try {
      const imported = sessionStorage.getItem('ascent_import_job');
      if (imported) {
        // Safety net: ensure any previous tailored draft is permanently archived before switching roles
        const prevDraftStr = localStorage.getItem('ascent_tailor_active_draft');
        if (prevDraftStr) {
          try {
            const prevDraft = JSON.parse(prevDraftStr);
            if (prevDraft?.result && prevDraft?.jobTitle) {
              persistTailoredRecord({
                resultData: prevDraft.result,
                jobTitle: prevDraft.jobTitle,
                company: prevDraft.company || '',
                jobDescription: prevDraft.jobDescription || '',
                applyUrl: prevDraft.applyUrl || '',
                appliedState: Boolean(prevDraft.appliedState)
              });
            }
          } catch {}
        }

        const parsed = JSON.parse(imported);
        if (parsed.jobTitle) setJobTitle(parsed.jobTitle);
        if (parsed.company) setCompany(parsed.company);
        if (parsed.jobDescription) setJobDescription(parsed.jobDescription);
        if (parsed.applyLink) setApplyUrl(parsed.applyLink);
        setFromRadar(true);
        sessionStorage.removeItem('ascent_import_job');
      } else if (typeof window !== 'undefined' && window.location.search.includes('import=radar')) {
        setFromRadar(true);
      } else {
        // Restore in-progress active draft so user never loses work when switching pages
        const draftStr = localStorage.getItem('ascent_tailor_active_draft');
        if (draftStr) {
          const draft = JSON.parse(draftStr);
          if (draft.jobTitle) setJobTitle(draft.jobTitle);
          if (draft.company) setCompany(draft.company);
          if (draft.jobDescription) setJobDescription(draft.jobDescription);
          if (draft.applyUrl) setApplyUrl(draft.applyUrl);
          if (draft.result) {
            if (!draft.saved || !draft.result.id) {
              // Automatically upgrade any legacy unsaved draft into permanent History & Tracker
              const { id, applyUrl: cleanedUrl } = persistTailoredRecord({
                resultData: draft.result,
                jobTitle: draft.jobTitle || 'Target Role',
                company: draft.company || '',
                jobDescription: draft.jobDescription || '',
                applyUrl: draft.applyUrl || '',
                appliedState: Boolean(draft.appliedState)
              });
              setResult({ ...draft.result, id, applyUrl: cleanedUrl });
              setSaved(true);
            } else {
              setResult(draft.result);
              setSaved(true);
            }
          } else if (typeof draft.saved === 'boolean') {
            setSaved(draft.saved);
          }
          if (typeof draft.appliedState === 'boolean') setAppliedState(draft.appliedState);
          if (draft.jobTitle || draft.jobDescription || draft.result) {
            setRestoredFromDraft(true);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to restore tailor draft:', e);
    } finally {
      setIsDraftLoaded(true);
    }

    const syncSavedJobs = () => setSavedJobs(readSavedJobs());
    window.addEventListener('ascent-storage-cleared', loadStoredTailorData);
    window.addEventListener(SAVED_JOBS_UPDATED_EVENT, syncSavedJobs);
    return () => {
      window.removeEventListener('ascent-storage-cleared', loadStoredTailorData);
      window.removeEventListener(SAVED_JOBS_UPDATED_EVENT, syncSavedJobs);
    };
  }, []);

  // Auto-persist active tailor draft to localStorage so switching pages never discards work
  useEffect(() => {
    if (!isDraftLoaded) return;

    try {
      if (jobTitle.trim() || jobDescription.trim() || result) {
        const draft = {
          jobTitle,
          company,
          jobDescription,
          applyUrl,
          result,
          saved,
          appliedState,
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem('ascent_tailor_active_draft', JSON.stringify(draft));
      } else {
        localStorage.removeItem('ascent_tailor_active_draft');
      }
    } catch (e) {
      console.warn('Failed to auto-save tailor draft:', e);
    }
  }, [isDraftLoaded, jobTitle, company, jobDescription, applyUrl, result, saved, appliedState]);

  // Keep auto-saved History & Job Tracker record synced when user edits job metadata
  useEffect(() => {
    if (!isDraftLoaded || !result?.id || !saved) return;

    try {
      persistTailoredRecord({
        resultData: result,
        jobTitle,
        company,
        jobDescription,
        applyUrl,
        appliedState
      });
    } catch (e) {
      console.warn('Failed to sync auto-saved tailor record:', e);
    }
  }, [isDraftLoaded, result, saved, jobTitle, company, jobDescription, applyUrl, appliedState]);

  // Warn user on page reload/close only while AI tailoring is actively running
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (loading) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loading]);

  const getApplyLink = () => {
    if (applyUrl && applyUrl.trim()) {
      const trimmed = applyUrl.trim();
      return trimmed.startsWith('http://') || trimmed.startsWith('https://') 
        ? trimmed 
        : `https://${trimmed}`;
    }
    const query = [jobTitle, company, 'apply job'].filter(Boolean).join(' ');
    return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  };

  const handleMarkAsApplied = () => {
    try {
      const apps = JSON.parse(localStorage.getItem('ascent_applications') || '[]');
      const targetCompany = company.trim() || 'Not Provided';
      const existingIdx = apps.findIndex((a: any) => 
        (result?.id && a.tailoredResumeId === result.id) || 
        (a.jobTitle === jobTitle && (a.company === targetCompany || a.company === 'Target Company' || (!company.trim() && a.company === 'Not Provided')))
      );

      if (existingIdx !== -1) {
        apps[existingIdx].status = 'APPLIED';
        if (applyUrl.trim() && !apps[existingIdx].applyUrl) {
          apps[existingIdx].applyUrl = applyUrl.trim();
        }
        if (apps[existingIdx].company === 'Target Company') {
          apps[existingIdx].company = targetCompany;
        }
        apps[existingIdx].updatedAt = new Date().toISOString();
      } else {
        const newApp = {
          id: crypto.randomUUID(),
          jobTitle,
          company: targetCompany,
          status: 'APPLIED',
          applyUrl: applyUrl.trim() || undefined,
          tailoredResumeId: result?.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        apps.push(newApp);
      }

      localStorage.setItem('ascent_applications', JSON.stringify(apps));
      setAppliedState(true);
      setSaved(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartFresh = () => {
    if (!result && (jobTitle.trim() || jobDescription.trim())) {
      const confirmDiscard = window.confirm('Clear all target job details and start fresh?');
      if (!confirmDiscard) return;
    }

    setJobTitle('');
    setCompany('');
    setApplyUrl('');
    setJobDescription('');
    setResult(null);
    setLoadedFromSaved(false);
    setSaved(false);
    setAppliedState(false);
    setError('');
    setFromRadar(false);
    setExpandedSections({ ats: false, coach: false, deflator: false, pivot: false, cv: false });
    setRestoredFromDraft(false);
    try {
      sessionStorage.removeItem('ascent_import_job');
      localStorage.removeItem('ascent_tailor_active_draft');
      if (typeof window !== 'undefined' && window.history.replaceState) {
        window.history.replaceState({}, '', '/tailor');
      }
    } catch {}
  };

  const executeTailor = async (activeResume: string) => {
    if (!jobTitle || !jobDescription) {
      setError('Please provide a target job title and description.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setSaved(false);
    setAppliedState(false);
    setRestoredFromDraft(false);

    try {
      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: activeResume, jobTitle, company, jobDescription }),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to tailor CV';
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          const text = await res.text().catch(() => '');
          if (res.status === 504 || text.includes('FUNCTION_INVOCATION_TIMEOUT') || text.includes('Gateway Timeout')) {
            errorMsg = 'AI analysis timed out. Processing speed has been optimized—please try clicking "Tailor & Score CV" again.';
          } else if (res.status >= 500) {
            errorMsg = `Server error (${res.status}). Please try again shortly.`;
          } else {
            errorMsg = text.slice(0, 150) || `Request failed with status ${res.status}`;
          }
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      const { id: autoSavedId, applyUrl: cleanedUrl } = persistTailoredRecord({
        resultData: data,
        jobTitle,
        company,
        jobDescription,
        applyUrl,
        appliedState: false
      });
      setResult({ ...data, id: autoSavedId, applyUrl: cleanedUrl });
      setSaved(true);
      setExpandedSections({ ats: false, coach: false, deflator: false, pivot: false, cv: false });
    } catch (err: any) {
      console.error(err);
      if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
        setError('Network connection interrupted or server timed out while analyzing your CV. Please check your connection and click "Tailor & Score CV" again.');
      } else {
        setError(err.message || 'An error occurred during CV tailoring.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePullSavedJob = (savedId: string) => {
    if (!savedId) return;
    const target = savedJobs.find((j) => j.id === savedId);
    if (!target) return;

    setJobTitle(target.title || '');
    setCompany(target.company || '');
    setJobDescription(target.description || '');
    setApplyUrl(target.applyLink || '');
    setResult(null);
    setError('');
    setSaved(false);
    setAppliedState(false);
    setFromRadar(false);
    setRestoredFromDraft(false);
    setLoadedFromSaved(true);
  };

  const handleTailor = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!resumeText) {
      setIsQuickUploadOpen(true);
      return;
    }
    executeTailor(resumeText);
  };

  const handleQuickUploadSuccess = (extractedText: string) => {
    setResumeText(extractedText);
    if (jobTitle.trim() && jobDescription.trim()) {
      executeTailor(extractedText);
    }
  };

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result.tailoredResume);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveAsPdf = () => {
    if (!result) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to save the CV as a PDF.');
      return;
    }

    const htmlContent = convertMarkdownToHtml(result.tailoredResume);
    
    // Extract candidate name from markdown title if possible (e.g. first # header)
    const nameMatch = result.tailoredResume.match(/^#\s+(.+)$/m);
    const candidateName = nameMatch ? nameMatch[1].trim() : 'Tailored';
    const cleanFileName = (candidateName.replace(/\s+/g, '_') + '_CV').replace(/[^a-zA-Z0-9_]/g, '');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${cleanFileName}</title>
          <meta charset="utf-8" />
          <style>
            @page {
              margin: 20mm;
            }
            @media print {
              body {
                margin: 0;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
            body {
              font-family: "Calibri", "Arial", sans-serif;
              color: #1e293b;
              line-height: 1.4;
              font-size: 10.5pt;
              margin: 0;
              padding: 0;
            }
            h1, h2, h3, p, ul, li {
              margin: 0;
              padding: 0;
            }
            p, li {
              color: #334155;
            }
            a {
              color: #1e3a8a;
              text-decoration: underline;
            }
            h1 {
              text-align: center;
              font-family: "Georgia", serif;
            }
            li {
              page-break-inside: avoid;
              break-inside: avoid;
            }
            h2 {
              page-break-after: avoid;
              break-after: avoid;
            }
          </style>
        </head>
        <body>
          <div style="width: 100%; max-width: 800px; margin: 0 auto;">
            ${htmlContent}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleLoadHistory = (item: any) => {
    setJobTitle(item.jobTitle);
    setCompany(item.company && item.company !== 'Target Company' && item.company !== 'Not Provided' ? item.company : '');
    setJobDescription(item.jobDescription || '');
    setApplyUrl(item.applyUrl || '');
    setResult({
      id: item.id,
      tailoredResume: item.tailoredResume,
      atsAnalysis: item.atsAnalysis,
      coachFeedback: item.coachFeedback,
      jdDeflator: item.jdDeflator,
      applyUrl: item.applyUrl
    });
    setExpandedSections({ ats: false, coach: false, deflator: false, pivot: false, cv: false });
    setSaved(true);
    setRestoredFromDraft(false);
    try {
      const apps = JSON.parse(localStorage.getItem('ascent_applications') || '[]');
      const match = apps.find((a: any) => 
        a.tailoredResumeId === item.id || 
        (a.jobTitle === item.jobTitle && (a.company === (item.company || 'Not Provided') || a.company === 'Target Company'))
      );
      if (match && match.status === 'APPLIED') {
        setAppliedState(true);
      } else {
        setAppliedState(false);
      }
    } catch {
      setAppliedState(false);
    }
    setError('');
  };

  const handleDeleteHistory = (id: string) => {
    if (confirm('Delete this tailored history record? This will also remove it from your sessions.')) {
      const list = JSON.parse(localStorage.getItem('ascent_tailored_resumes') || '[]');
      const updated = list.filter((r: any) => r.id !== id);
      localStorage.setItem('ascent_tailored_resumes', JSON.stringify(updated));
      setHistoryList(updated);

      // If currently showing deleted item, clear results
      if (result && result.id === id) {
        setResult(null);
        setJobTitle('');
        setCompany('');
        setJobDescription('');
        setApplyUrl('');
        setAppliedState(false);
        setSaved(false);
      }
    }
  };

  return (
    <div className="max-w-7xl 2xl:max-w-[1600px] w-full mx-auto space-y-6">
      {fromRadar && (
        <div className="flex items-center gap-2 flex-wrap animate-in fade-in duration-200">
          <Link 
            href="/radar"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Smart Job Radar</span>
          </Link>
          <span className="text-xs text-slate-500 font-medium">
            Imported role: <strong className="text-slate-800">{jobTitle || 'Job Posting'}</strong> {company ? `at ${company}` : ''}
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Tailor & ATS Scorecard</h2>
            {result && saved && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Auto-saved to History &amp; Tracker</span>
              </span>
            )}
            {!result && (jobTitle || jobDescription) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200">
                <Check className="h-3 w-3 text-emerald-600" />
                <span>Draft auto-saved locally</span>
              </span>
            )}
          </div>
          <p className="text-slate-500 text-base">
            Optimize your experience for target roles. Enter the target job specs below to generate an ATS-compatible CV and view transition analytics.
          </p>
        </div>
      </div>

      {restoredFromDraft && (
        <div className="p-3.5 bg-slate-100/90 border border-slate-200 rounded-xl text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-indigo-600 flex-shrink-0" />
            <span>
              Restored your in-progress draft for <strong>{jobTitle || 'Target Role'}</strong>. All fields and tailored analyses are preserved across page switches.
            </span>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setRestoredFromDraft(false)}
              className="text-slate-500 hover:text-slate-800 font-semibold px-2 py-0.5 rounded hover:bg-slate-200/60 transition-colors"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={handleStartFresh}
              className="text-rose-600 hover:text-rose-800 font-semibold px-2 py-0.5 rounded hover:bg-rose-50 transition-colors"
            >
              Discard draft
            </button>
          </div>
        </div>
      )}

      {!resumeText && (
        <div className="p-4 bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 rounded-xl border border-indigo-200 text-indigo-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-lg flex-shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-slate-900">
                {jobTitle ? `Ready to tailor for "${jobTitle}"!` : 'Upload your Master CV to tailor'}
              </p>
              <p className="text-xs text-slate-600">
                Add your resume to unlock ATS optimization, interview defensibility checks, and keyword gap analysis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsQuickUploadOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all whitespace-nowrap self-start sm:self-center flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Master CV</span>
          </button>
        </div>
      )}

      {/* Top Grid Panel: Form & Results side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        {/* Left Column: Target Job Details Form (2/5 columns = 40%) */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6 h-full flex flex-col justify-between animate-in fade-in duration-200">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800 text-base uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  <span>Target Job Details</span>
                </h3>
                <div className="flex items-center gap-2">
                  {(jobTitle || jobDescription) && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded flex items-center gap-1">
                      <Check className="h-2.5 w-2.5 text-emerald-600" />
                      <span>Draft auto-saved</span>
                    </span>
                  )}
                  {(result || jobTitle || jobDescription || applyUrl) && (
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition-colors px-2 py-1 rounded hover:bg-slate-100 border border-transparent hover:border-slate-200"
                      title="Clear all fields and start fresh"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Start fresh</span>
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleTailor} className="space-y-4">
                {savedJobs.length > 0 ? (
                  <div className="p-3 bg-indigo-50/70 rounded-lg border border-indigo-200/80 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="pull-saved-job-select"
                        className="text-xs font-bold text-indigo-900 flex items-center gap-1.5"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-indigo-600 fill-indigo-600/20" />
                        <span>Pull from Saved Jobs ({savedJobs.length})</span>
                      </label>
                      {loadedFromSaved && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                          <Check className="h-2.5 w-2.5" />
                          <span>Loaded</span>
                        </span>
                      )}
                    </div>
                    <select
                      id="pull-saved-job-select"
                      disabled={loading}
                      value=""
                      onChange={(e) => handlePullSavedJob(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-indigo-200 rounded-md text-xs font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                    >
                      <option value="">Choose a saved job to auto-fill title, company &amp; JD...</option>
                      {savedJobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title} — {job.company || 'Not Provided'}
                          {job.matchScore ? ` (${job.matchScore}% fit)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : !jobTitle && !jobDescription ? (
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 text-xs text-slate-600 flex items-center gap-2">
                    <Bookmark className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                    <span>
                      Save jobs on{' '}
                      <Link href="/radar" className="text-indigo-600 hover:text-indigo-800 font-semibold underline">
                        Smart Job Radar
                      </Link>{' '}
                      to pull them straight in here without copying &amp; pasting.
                    </span>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-600">Target Job Title</label>
                  <input
                    type="text"
                    required
                    disabled={loading}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Project Manager, Staff Engineer"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-base focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-600">Company Name (Optional)</label>
                  <input
                    type="text"
                    disabled={loading}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Google, Stripe, Acme Corp"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-base focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold text-slate-600">Application Link / URL (Optional)</label>
                    {applyUrl && (
                      <a 
                        href={getApplyLink()} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold"
                        title="Test application link"
                      >
                        <span>Test link</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    disabled={loading}
                    value={applyUrl}
                    onChange={(e) => setApplyUrl(e.target.value)}
                    placeholder="e.g. https://careers.company.com/job/123 or job portal link"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-600">Job Description</label>
                  <textarea
                    required
                    disabled={loading}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the target job description here..."
                    rows={22}
                    className="w-full p-4 border border-slate-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-indigo-500 outline-none resize-none leading-relaxed"
                  />
                </div>
              </form>
            </div>

            <div className="space-y-4">
              {error && (
                <div className="p-3 bg-amber-50 text-amber-950 text-sm rounded-lg border border-amber-300 flex items-start gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={handleTailor}
                disabled={loading || !jobTitle || !jobDescription}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-base font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>Tailoring CV...</span>
                  </>
                ) : !resumeText ? (
                  <>
                    <Sparkles className="h-5 w-5 text-amber-300" />
                    <span>Upload CV & Tailor</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    <span>Tailor & Score CV</span>
                  </>
                )}
              </button>

            </div>
          </div>
        </div>

        {/* Right Column: Key-Points-First Report Layout (3/5 columns = 60%) */}
        <div className="lg:col-span-3 flex flex-col space-y-4">
          {result ? (() => {
            const coachStrengths = getBulletItems(result.coachFeedback?.strengths);
            const coachGaps = getBulletItems(result.coachFeedback?.gaps);
            const coachSuggestions = getBulletItems(result.coachFeedback?.suggestions);
            const scoreDelta = result.atsAnalysis.afterScore - result.atsAnalysis.beforeScore;
            const translations = result.atsAnalysis.transferableSkills || [];
            const cvPreviewLines = result.tailoredResume.split('\n').slice(0, 6).join('\n');

            return (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Report Header & Single Action Bar */}
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                        Tailoring Report
                      </span>
                      <button
                        type="button"
                        onClick={toggleAllSections}
                        className="text-[11px] font-semibold text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer"
                      >
                        {allExpanded ? 'Collapse all details' : 'Expand all details'}
                      </button>
                    </div>
                    <h3 className="text-lg font-extrabold tracking-tight truncate">
                      {jobTitle || 'Target Role'}
                      {company.trim() ? <span className="text-indigo-200 font-semibold"> · {company.trim()}</span> : null}
                    </h3>
                    <p className="text-xs text-slate-300">
                      Key points first — expand any section below for full evidence and breakdowns.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                    <a
                      href={getApplyLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg shadow-sm transition-colors"
                      title={applyUrl ? 'Open the official job application link' : 'Search Google Jobs to apply for this role'}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Apply ↗</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleMarkAsApplied}
                      disabled={appliedState}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                        appliedState
                          ? 'bg-emerald-800/80 border-emerald-600 text-emerald-100 cursor-default'
                          : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      }`}
                    >
                      {appliedState ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          <span>Applied</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5 text-indigo-300" />
                          <span>Mark Applied</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-white/5 hover:bg-white/15 border border-white/15 rounded-lg transition-colors cursor-pointer"
                      title="Clear inputs and start a new role"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Start fresh</span>
                    </button>
                  </div>
                </div>

                {/* 1. ATS SCORE */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                          1
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">ATS Score</h4>
                          <p className="text-xs text-slate-500">Keyword &amp; ATS compatibility before vs. after tailoring</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-bold flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                          {result.atsAnalysis.matchingKeywords.length} matched
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                          {result.atsAnalysis.missingKeywords.length} missing
                        </span>
                      </div>
                    </div>

                    <div className={`grid grid-cols-1 ${masterCvBaseline ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                      {masterCvBaseline && (
                        <div className="flex items-center gap-3 bg-purple-50/40 p-3 rounded-xl border border-purple-200/80">
                          <div className="h-12 w-12 shrink-0 rounded-full border-4 border-purple-500 bg-white flex flex-col items-center justify-center shadow-2xs">
                            <span className="text-sm font-black text-purple-950">{masterCvBaseline.overallScore}</span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-800 text-xs">Master CV</span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-800">
                                {masterCvBaseline.rating}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">Role-agnostic baseline</p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="h-12 w-12 shrink-0 rounded-full border-4 border-slate-300 bg-white flex flex-col items-center justify-center shadow-2xs">
                          <span className="text-sm font-black text-slate-700">{result.atsAnalysis.beforeScore}</span>
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 text-xs block">Before Tailoring</span>
                          <p className="text-[11px] text-slate-500">Original role match</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 bg-blue-50/60 p-3 rounded-xl border border-blue-300">
                        <div className="h-12 w-12 shrink-0 rounded-full border-4 border-blue-600 bg-white flex flex-col items-center justify-center shadow-2xs">
                          <span className="text-sm font-black text-blue-950">{result.atsAnalysis.afterScore}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-blue-950 text-xs">After Tailoring</span>
                            {scoreDelta > 0 && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-emerald-100 text-emerald-800">
                                +{scoreDelta}%
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-blue-700 font-medium">Optimized ATS score</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSection('ats')}
                    className="w-full px-5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border-t border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    <span>
                      {expandedSections.ats
                        ? 'Hide keyword & upskilling details'
                        : `View keyword breakdown & ${result.atsAnalysis.learningActions.length} upskilling ${result.atsAnalysis.learningActions.length === 1 ? 'action' : 'actions'}`}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${expandedSections.ats ? 'rotate-180' : ''}`} />
                  </button>

                  {expandedSections.ats && (
                    <div className="p-5 border-t border-slate-200/80 space-y-5 animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <CheckCircle className="h-4 w-4 text-blue-700" />
                            <span>Matching Keywords ({result.atsAnalysis.matchingKeywords.length})</span>
                          </h5>
                          <div className="flex flex-wrap gap-1.5">
                            {result.atsAnalysis.matchingKeywords.map((kw, i) => (
                              <span key={i} className="px-2.5 py-1 rounded bg-blue-50 text-blue-900 text-xs font-semibold border border-blue-200 flex items-center gap-1">
                                <span className="text-blue-700 font-bold">✓</span>
                                <span>{kw}</span>
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <AlertTriangle className="h-4 w-4 text-amber-700" />
                            <span>Missing Keywords ({result.atsAnalysis.missingKeywords.length})</span>
                          </h5>
                          <div className="flex flex-wrap gap-1.5">
                            {result.atsAnalysis.missingKeywords.map((kw, i) => (
                              <span key={i} className="px-2.5 py-1 rounded bg-amber-50 text-amber-950 text-xs font-semibold border border-dashed border-amber-300 flex items-center gap-1">
                                <span className="text-amber-700 font-bold">✕</span>
                                <span>{kw}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {result.atsAnalysis.learningActions.length > 0 && (
                        <div className="space-y-2.5 pt-4 border-t border-slate-100">
                          <h5 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-indigo-500" />
                            <span>Recommended Upskilling Actions</span>
                          </h5>
                          <ul className="space-y-2">
                            {result.atsAnalysis.learningActions.map((action, i) => (
                              <li key={i} className="flex gap-2.5 items-start text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 leading-relaxed">
                                <span className="h-5 w-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold mt-0.5 flex-shrink-0">
                                  {i + 1}
                                </span>
                                <span>{action}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* 2. COACH EVALUATION */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                          2
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">Coach Evaluation</h4>
                          <p className="text-xs text-slate-500">Strategic fit, strengths, gaps, and positioning advice</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 bg-indigo-50/70 px-3 py-1.5 rounded-xl border border-indigo-200">
                        <span className="text-lg font-black text-indigo-900 leading-none">
                          {result.coachFeedback?.alignmentScore || 0}
                        </span>
                        <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider leading-tight">
                          Coach<br />Fit Score
                        </span>
                      </div>
                    </div>

                    {coachStrengths.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {coachStrengths.length} {coachStrengths.length === 1 ? 'strength' : 'strengths'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                            {coachGaps.length} {coachGaps.length === 1 ? 'gap' : 'gaps'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                            {coachSuggestions.length} {coachSuggestions.length === 1 ? 'suggestion' : 'suggestions'}
                          </span>
                        </div>
                        <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200/70 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                          <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span><strong className="text-emerald-950">Top strength:</strong> {coachStrengths[0]}</span>
                        </div>
                      </div>
                    ) : result.coachFeedback?.feedbackText ? (
                      <p className="text-xs text-slate-600 line-clamp-2 italic leading-relaxed">
                        &ldquo;{result.coachFeedback.feedbackText}&rdquo;
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSection('coach')}
                    className="w-full px-5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border-t border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    <span>{expandedSections.coach ? 'Hide full coach evaluation' : 'View strengths, gaps & coaching suggestions'}</span>
                    <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${expandedSections.coach ? 'rotate-180' : ''}`} />
                  </button>

                  {expandedSections.coach && (
                    <div className="p-5 border-t border-slate-200/80 bg-indigo-50/20 space-y-4 animate-in fade-in duration-150">
                      {result.coachFeedback?.strengths ? (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider">
                              <CheckCircle className="h-4 w-4 text-emerald-600" />
                              <span>Top Transferable Strengths</span>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-emerald-200/70 shadow-2xs leading-relaxed">
                              {renderBulletPoints(result.coachFeedback.strengths, 'No strengths analysis available.')}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
                              <AlertTriangle className="h-4 w-4 text-amber-700" />
                              <span>Key Alignment Gaps</span>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-amber-200/80 shadow-2xs leading-relaxed">
                              {renderBulletPoints(result.coachFeedback.gaps, 'No gap analysis available.')}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs uppercase tracking-wider">
                              <MessageSquare className="h-4 w-4 text-indigo-600" />
                              <span>Coaching Suggestions</span>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-indigo-200/80 shadow-2xs leading-relaxed">
                              {renderBulletPoints(result.coachFeedback.suggestions, 'No suggestions available.')}
                            </div>
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-slate-700 bg-white p-4 rounded-xl border border-indigo-100 shadow-2xs whitespace-pre-wrap leading-relaxed italic">
                          &ldquo;{result.coachFeedback?.feedbackText || 'No coach evaluation text available.'}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {/* 3. JD DEFLATOR */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-amber-500 text-slate-950 text-xs font-black flex items-center justify-center flex-shrink-0">
                          3
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">JD Deflator</h4>
                          <p className="text-xs text-slate-500">Separates true dealbreakers from learnable wishlists</p>
                        </div>
                      </div>

                      {result.jdDeflator && (
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          result.jdDeflator.mustHavesMatchRate >= 80
                            ? 'bg-blue-50 text-blue-900 border-blue-200'
                            : result.jdDeflator.mustHavesMatchRate >= 60
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}>
                          {result.jdDeflator.mustHavesMatchRate >= 80
                            ? 'Strong Fit'
                            : result.jdDeflator.mustHavesMatchRate >= 60
                            ? 'Viable with Positioning'
                            : 'Structural Gap'}
                        </span>
                      )}
                    </div>

                    {result.jdDeflator ? (
                      <>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                          {result.jdDeflator.verdict}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <ShieldAlert className="h-3.5 w-3.5 text-indigo-700" />
                                <span>Must-Haves</span>
                              </span>
                              <span className={`text-sm font-black ${
                                result.jdDeflator.mustHavesMatchRate >= 80 ? 'text-blue-700' : 'text-slate-800'
                              }`}>
                                {result.jdDeflator.mustHavesMatchRate}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${result.jdDeflator.mustHavesMatchRate >= 80 ? 'bg-blue-600' : 'bg-amber-500'}`}
                                style={{ width: `${result.jdDeflator.mustHavesMatchRate}%` }}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {result.jdDeflator.mustHaves.filter((m) => m.matched).length} of {result.jdDeflator.mustHaves.length} dealbreakers matched
                            </p>
                          </div>

                          <div className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                                <span>Wishlist (Learnable)</span>
                              </span>
                              <span className="text-sm font-black text-slate-700">
                                {result.jdDeflator.goodToHavesMatchRate}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-400 rounded-full"
                                style={{ width: `${result.jdDeflator.goodToHavesMatchRate}%` }}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {result.jdDeflator.goodToHaves.filter((g) => g.matched).length} of {result.jdDeflator.goodToHaves.length} preferences matched
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-lg border border-slate-200">
                        This tailored record was created before JD Deflator was added. Re-tailor to generate the dealbreaker vs. wishlist breakdown.
                      </p>
                    )}
                  </div>

                  {result.jdDeflator && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleSection('deflator')}
                        className="w-full px-5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border-t border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        <span>
                          {expandedSections.deflator
                            ? 'Hide requirements breakdown'
                            : `View all ${result.jdDeflator.mustHaves.length + result.jdDeflator.goodToHaves.length} requirements & evidence`}
                        </span>
                        <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${expandedSections.deflator ? 'rotate-180' : ''}`} />
                      </button>

                      {expandedSections.deflator && (
                        <div className="p-5 border-t border-slate-200/80 space-y-5 animate-in fade-in duration-150">
                          <div className="bg-slate-50/80 border border-slate-200/90 rounded-xl overflow-hidden text-xs">
                            <button
                              type="button"
                              onClick={() => setShowExplainer(!showExplainer)}
                              className="w-full px-4 py-2.5 flex items-center justify-between text-left font-bold text-slate-700 hover:bg-slate-100/70 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <HelpCircle className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                                <span>How does the JD Deflator classify requirements?</span>
                              </div>
                              <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform duration-200 ${showExplainer ? 'rotate-180' : ''}`} />
                            </button>

                            {showExplainer && (
                              <div className="p-4 pt-3 border-t border-slate-200/60 bg-white space-y-3">
                                <p className="text-slate-500 leading-relaxed text-xs">
                                  Ascent applies a 4-layer heuristic model to separate true screening dealbreakers from flexible wishlist preferences:
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
                                    <span className="font-bold text-slate-800 text-xs block">1. Structural Section Cues</span>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                      Distinguishes <em>&quot;Minimum Qualifications&quot;</em> from <em>&quot;Preferred / Bonus Pluses&quot;</em>.
                                    </p>
                                  </div>
                                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
                                    <span className="font-bold text-slate-800 text-xs block">2. Linguistic Modality &amp; Verbs</span>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                      <em>&quot;5+ years required&quot;</em> signals a hard filter; <em>&quot;familiarity with&quot;</em> signals flexibility.
                                    </p>
                                  </div>
                                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
                                    <span className="font-bold text-slate-800 text-xs block">3. Learnability Horizon</span>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                      6+ month foundations &rarr; Must-Have; interchangeable tools &rarr; Good-to-Have.
                                    </p>
                                  </div>
                                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
                                    <span className="font-bold text-slate-800 text-xs block">4. Centrality to Deliverables</span>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                      Daily core deliverables outweigh auxiliary stack wishlists.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                  Day-1 Must-Haves ({result.jdDeflator.mustHaves.length})
                                </h5>
                              </div>
                              <div className="space-y-2.5">
                                {result.jdDeflator.mustHaves.map((item, idx) => (
                                  <div
                                    key={idx}
                                    className={`p-3 rounded-xl border ${
                                      item.matched
                                        ? 'bg-white border-slate-200'
                                        : 'bg-amber-50/50 border-amber-300 border-dashed'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-center gap-1.5">
                                        {item.matched ? (
                                          <CheckCircle2 className="h-4 w-4 text-blue-700 flex-shrink-0" />
                                        ) : (
                                          <XCircle className="h-4 w-4 text-amber-800 flex-shrink-0" />
                                        )}
                                        <span className="text-xs font-bold text-slate-800 leading-snug">
                                          {item.skill}
                                        </span>
                                      </div>
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex-shrink-0 ${
                                        item.matched
                                          ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                          : 'bg-amber-100 text-amber-950 border border-amber-300 border-dashed'
                                      }`}>
                                        {item.matched ? '✓ Verified' : '✕ Gap'}
                                      </span>
                                    </div>
                                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                                      <p className="text-slate-600">
                                        <strong className="text-slate-700">Why it matters: </strong>
                                        {item.recruiterRationale}
                                      </p>
                                      <p className="text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                                        <strong className="text-slate-800">CV Evidence: </strong>
                                        {item.candidateEvidence}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                  Wishlist / Learnable ({result.jdDeflator.goodToHaves.length})
                                </h5>
                              </div>
                              <div className="space-y-2.5">
                                {result.jdDeflator.goodToHaves.map((item, idx) => (
                                  <div
                                    key={idx}
                                    className={`p-3 rounded-xl border ${
                                      item.matched
                                        ? 'bg-white border-slate-200'
                                        : 'bg-amber-50/30 border-amber-200/80'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-center gap-1.5">
                                        {item.matched ? (
                                          <CheckCircle2 className="h-4 w-4 text-blue-700 flex-shrink-0" />
                                        ) : (
                                          <Zap className="h-4 w-4 text-amber-600 flex-shrink-0" />
                                        )}
                                        <span className="text-xs font-bold text-slate-800 leading-snug">
                                          {item.skill}
                                        </span>
                                      </div>
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex-shrink-0 ${
                                        item.matched
                                          ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                                      }`}>
                                        {item.matched ? '✓ Bonus' : '▲ Learnable'}
                                      </span>
                                    </div>
                                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                                      <p className="text-slate-600">
                                        <strong className="text-slate-700">Why flexible: </strong>
                                        {item.recruiterRationale}
                                      </p>
                                      <p className="text-amber-950 bg-amber-50/70 p-2 rounded border border-amber-200">
                                        <strong>💡 Bridge: </strong>
                                        {item.substituteAdvice}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>

                {/* 4. PIVOT TRANSLATOR */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-slate-800 text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                          4
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">Pivot Translator</h4>
                          <p className="text-xs text-slate-500">How your experience was reframed for this role without over-claiming</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {translations.length} {translations.length === 1 ? 'translation' : 'translations'}
                      </span>
                    </div>

                    {translations.length > 0 && !expandedSections.pivot && (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="text-slate-600 line-clamp-2">
                          <span className="font-bold text-slate-500 uppercase text-[10px] mr-1.5">From:</span>
                          {translations[0].original}
                        </div>
                        <div className="text-slate-800 font-medium line-clamp-2">
                          <span className="font-bold text-amber-700 uppercase text-[10px] mr-1.5">To:</span>
                          {translations[0].tailored}
                        </div>
                      </div>
                    )}
                  </div>

                  {translations.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleSection('pivot')}
                        className="w-full px-5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border-t border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        <span>
                          {expandedSections.pivot
                            ? 'Hide pivot translations'
                            : `View all ${translations.length} experience translations & rationale`}
                        </span>
                        <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${expandedSections.pivot ? 'rotate-180' : ''}`} />
                      </button>

                      {expandedSections.pivot && (
                        <div className="p-5 border-t border-slate-200/80 space-y-3 animate-in fade-in duration-150">
                          {translations.map((item, i) => (
                            <div key={i} className="p-4 rounded-xl border border-slate-200 space-y-2.5 bg-white">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Original Experience</span>
                                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100 leading-relaxed">
                                    {item.original}
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Tailored Experience</span>
                                  <p className="text-xs text-slate-800 bg-amber-50/50 p-2.5 rounded border border-amber-100 font-semibold leading-relaxed">
                                    {item.tailored}
                                  </p>
                                </div>
                              </div>
                              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-slate-600 leading-relaxed">
                                <span className="font-bold text-slate-700">Rationale: </span>
                                {item.explanation}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </section>

                {/* 5. TAILORED CV */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-5 space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="h-6 w-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                          5
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">Tailored CV</h4>
                          <p className="text-xs text-slate-500">Ready-to-use markdown resume optimized for this role</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-slate-700 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{copied ? 'Copied!' : 'Copy markdown'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveAsPdf}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-2xs"
                        >
                          <FileText className="h-3.5 w-3.5 text-red-300" />
                          <span>Save as PDF</span>
                        </button>
                      </div>
                    </div>

                    {!expandedSections.cv && (
                      <div className="relative rounded-xl border border-slate-100 bg-slate-50 overflow-hidden">
                        <pre className="whitespace-pre-wrap font-mono text-xs text-slate-600 leading-relaxed p-3.5 max-h-28 overflow-hidden">
                          {cvPreviewLines}
                        </pre>
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-50 via-slate-50/80 to-transparent pointer-events-none" />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSection('cv')}
                    className="w-full px-5 py-2.5 bg-slate-50 hover:bg-slate-100/80 border-t border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    <span>{expandedSections.cv ? 'Collapse full tailored CV' : 'Expand full tailored CV'}</span>
                    <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${expandedSections.cv ? 'rotate-180' : ''}`} />
                  </button>

                  {expandedSections.cv && (
                    <div className="p-5 border-t border-slate-200/80 animate-in fade-in duration-150">
                      <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80 max-h-[700px] overflow-y-auto">
                        {result.tailoredResume}
                      </pre>
                    </div>
                  )}
                </section>
              </div>
            );
          })() : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center h-[880px] text-slate-400 p-8 gap-3 animate-in fade-in duration-200">
              <Sparkles className="h-16 w-16 stroke-[1.5] animate-pulse text-slate-300" />
              <h4 className="font-bold text-slate-800 text-base">Awaiting Target Parameters</h4>
              <p className="text-sm text-slate-500 text-center max-w-sm leading-relaxed">
                Enter your target Job Title and paste the Job Description on the left, then click Tailor CV to run the AI engine.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full-Width Tailoring History Panel */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in duration-300">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
              Tailoring History
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
              {historyList.length}
            </span>
          </div>

          {historyList.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="history-sort" className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <ArrowUpDown className="h-3.5 w-3.5 text-indigo-600" />
                <span className="hidden sm:inline">Sort by:</span>
              </label>
              <select
                id="history-sort"
                value={historySortBy}
                onChange={(e) => setHistorySortBy(e.target.value as HistorySortOption)}
                className="text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer transition-colors shadow-2xs"
              >
                <option value="date-desc">Date: Newest first</option>
                <option value="date-asc">Date: Oldest first</option>
                <option value="score-desc">Fit Score: Highest first</option>
                <option value="score-asc">Fit Score: Lowest first</option>
              </select>
            </div>
          )}
        </div>

        {historyList.length === 0 ? (
          <p className="text-sm text-slate-400 italic">No past versions tailored yet.</p>
        ) : (
          <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-1">
            {sortedHistoryList.map((item) => {
              const isCurrent = result?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => handleLoadHistory(item)}
                  className={`p-3 rounded-lg border transition-all flex items-center justify-between gap-4 group relative cursor-pointer ${
                    isCurrent 
                      ? 'border-indigo-600 bg-indigo-50/20 shadow-sm shadow-indigo-100/50 font-medium' 
                      : 'border-slate-200 bg-slate-50/30 hover:bg-slate-50 hover:border-slate-350'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between flex-1 gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <h4 className={`font-bold text-sm truncate ${
                        isCurrent ? 'text-indigo-900 font-extrabold' : 'text-slate-800'
                      }`}>
                        {item.jobTitle}
                      </h4>
                      {item.company && item.company.trim() !== '' && item.company !== 'Target Company' && item.company !== 'Not Provided' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-[180px]">
                          <Building2 className="h-3 w-3 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{item.company}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs flex-shrink-0">
                      <span className="text-slate-500 font-medium">
                        Fit Score: <span className="font-extrabold text-indigo-600">{item.coachFeedback?.alignmentScore ?? item.atsAnalysis?.afterScore ?? 0}%</span>
                      </span>
                      <span className="text-slate-350 hidden sm:inline">•</span>
                      <span className="text-slate-400">
                        {(() => {
                          const d = new Date(item.createdAt);
                          return !isNaN(d.getTime()) ? d.toLocaleDateString() : 'Recent';
                        })()}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteHistory(item.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-650 opacity-0 group-hover:opacity-100 transition-opacity rounded flex-shrink-0 ml-2"
                    title="Delete record"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick CV Upload Modal */}
      <QuickUploadModal
        isOpen={isQuickUploadOpen}
        onClose={() => setIsQuickUploadOpen(false)}
        onSuccess={handleQuickUploadSuccess}
        title="Upload CV to Tailor"
        subtitle="Upload your Master CV to unlock ATS scorecard analysis, bullet point rewriting, and keyword gap analysis."
      />
    </div>
  );
}
