'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Radar, 
  Search, 
  MapPin, 
  Briefcase, 
  Clock, 
  ExternalLink, 
  Sparkles, 
  Check, 
  Info, 
  Zap, 
  DollarSign,
  Building2,
  Filter,
  ArrowDownWideNarrow,
  X,
  Upload,
  Bookmark,
  BookmarkCheck
} from 'lucide-react';
import { isBlockedJob } from '@/lib/job-blocklist';
import { extractJobKeyPoints } from '@/lib/job-summary';
import {
  readSavedJobs,
  toggleSavedJob,
  isJobBookmarked,
  getSavedJobKey,
  SAVED_JOBS_UPDATED_EVENT,
  type SavedJob,
} from '@/lib/saved-jobs';
import {
  EXPERIENCE_LEVELS,
  EMPLOYMENT_TYPES,
  classifyJob,
  matchesJobFilters,
  type ExperienceLevel,
  type EmploymentType,
} from '@/lib/job-filters';
import QuickUploadModal from '@/components/QuickUploadModal';

interface RadarJob {
  id: string;
  title: string;
  company: string;
  location: string;
  via: string;
  description: string;
  keyPoints?: string[];
  postedAt?: string;
  scheduleType?: string;
  experienceLevels?: ExperienceLevel[];
  employmentType?: EmploymentType;
  salary?: string;
  applyLink?: string;
  thumbnail?: string;
  matchScore?: number;
  matchRationale?: string;
  topMatches?: string[];
}

export default function RadarPage() {
  const router = useRouter();
  
  // Search inputs
  const [roleQuery, setRoleQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('Singapore');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [selectedExperienceLevels, setSelectedExperienceLevels] = useState<ExperienceLevel[]>([]);
  const [selectedEmploymentTypes, setSelectedEmploymentTypes] = useState<EmploymentType[]>([]);
  
  // Actively searched / displayed parameters
  const [searchedRole, setSearchedRole] = useState('');
  const [searchedLocation, setSearchedLocation] = useState('Singapore');
  
  // App state
  const [jobs, setJobs] = useState<RadarJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [isExtractingRoles, setIsExtractingRoles] = useState(false);
  const [suggestedRoles, setSuggestedRoles] = useState<string[]>([]);
  const [detectedDomain, setDetectedDomain] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(true);
  const [demoMessage, setDemoMessage] = useState('');
  const [portalsSurveyed, setPortalsSurveyed] = useState<string[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [activeTab, setActiveTab] = useState<'results' | 'saved'>('results');
  const [hasMasterResume, setHasMasterResume] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [isQuickUploadOpen, setIsQuickUploadOpen] = useState(false);

  // Initial load
  useEffect(() => {
    const loadRadarState = () => {
      try {
        const savedResume = localStorage.getItem('ascent_master_resume') || '';
        if (savedResume) {
          setHasMasterResume(true);
          setResumeText(savedResume);
        }

        // Load cached suggestions if available
        const cachedSuggestions = localStorage.getItem('ascent_radar_suggested_roles');
        if (cachedSuggestions) {
          setSuggestedRoles(JSON.parse(cachedSuggestions));
        }
        const cachedDomain = localStorage.getItem('ascent_radar_domain');
        if (cachedDomain) {
          setDetectedDomain(cachedDomain);
        }

        // Load already saved applications to show checkmark
        const savedApps = JSON.parse(localStorage.getItem('ascent_applications') || '[]');
        const savedTitles = new Set<string>(savedApps.map((a: any) => `${a.jobTitle}-${a.company}`));
        setSavedJobIds(savedTitles);

        // Load bookmarked jobs for "Saved Jobs" tab
        setSavedJobs(readSavedJobs());

        // Restore last searched parameters
        const lastRole = sessionStorage.getItem('ascent_radar_cached_role') || localStorage.getItem('ascent_radar_last_role') || '';
        const lastLocation = sessionStorage.getItem('ascent_radar_cached_location') || localStorage.getItem('ascent_radar_last_location') || 'Singapore';
        const lastRemoteStr = sessionStorage.getItem('ascent_radar_cached_remote') || localStorage.getItem('ascent_radar_last_remote');
        const lastRemote = lastRemoteStr === 'true';

        if (lastRole) {
          setRoleQuery(lastRole);
        }
        if (lastLocation) {
          setLocationQuery(lastLocation);
        }
        setRemoteOnly(lastRemote);

        const savedExpStr = sessionStorage.getItem('ascent_radar_experience_levels') || localStorage.getItem('ascent_radar_experience_levels');
        setSelectedExperienceLevels(savedExpStr ? JSON.parse(savedExpStr) : []);

        const savedEmpStr = sessionStorage.getItem('ascent_radar_employment_types') || localStorage.getItem('ascent_radar_employment_types');
        setSelectedEmploymentTypes(savedEmpStr ? JSON.parse(savedEmpStr) : []);

        // Restore cached job cards so user doesn't have to re-search from scratch
        const cachedJobsStr = sessionStorage.getItem('ascent_radar_cached_jobs') || localStorage.getItem('ascent_radar_cached_jobs');
        if (cachedJobsStr && lastRole) {
          const parsedJobs: RadarJob[] = JSON.parse(cachedJobsStr);
          if (Array.isArray(parsedJobs) && parsedJobs.length > 0) {
            setJobs(parsedJobs);
            setSearchedRole(lastRole);
            setSearchedLocation(lastLocation);
          }
        }
      } catch (err) {
        console.error('Error loading radar state:', err);
      }
    };

    loadRadarState();

    const syncSavedJobs = () => setSavedJobs(readSavedJobs());
    window.addEventListener('ascent-storage-cleared', loadRadarState);
    window.addEventListener(SAVED_JOBS_UPDATED_EVENT, syncSavedJobs);
    return () => {
      window.removeEventListener('ascent-storage-cleared', loadRadarState);
      window.removeEventListener(SAVED_JOBS_UPDATED_EVENT, syncSavedJobs);
    };
  }, []);

  const fetchRadarJobs = async (q: string, loc: string, remote: boolean, explicitResume?: string) => {
    const trimmedQuery = q.trim();
    const trimmedLocation = loc.trim();

    if (!trimmedQuery) {
      setJobs([]);
      setSearchedRole('');
      setSearchedLocation(trimmedLocation);
      try {
        localStorage.removeItem('ascent_radar_last_role');
        localStorage.removeItem('ascent_radar_cached_jobs');
        sessionStorage.removeItem('ascent_radar_cached_role');
        sessionStorage.removeItem('ascent_radar_cached_jobs');
      } catch {}
      return;
    }

    setActiveTab('results');
    setLoading(true);
    setSearchedRole(trimmedQuery);
    setSearchedLocation(trimmedLocation);

    try {
      // Ensure we always capture the resume text, even before state re-renders
      let activeResume = explicitResume !== undefined ? explicitResume : resumeText;
      if (!activeResume && typeof window !== 'undefined') {
        activeResume = localStorage.getItem('ascent_master_resume') || '';
        if (activeResume && !resumeText) {
          setResumeText(activeResume);
          setHasMasterResume(true);
        }
      }

      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmedQuery,
          location: trimmedLocation,
          remoteOnly: remote,
          resumeText: activeResume || undefined,
          experienceLevels: selectedExperienceLevels,
          employmentTypes: selectedEmploymentTypes
        })
      });

      if (res.ok) {
        const data = await res.json();
        const returnedJobs: RadarJob[] = (data.jobs || []).filter((j: RadarJob) => !isBlockedJob(j));
        // Ensure sorted by matchScore descending (highest match on top)
        returnedJobs.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
        setJobs(returnedJobs);
        setIsDemo(data.isDemo || false);
        setHasApiKey(data.hasApiKey ?? true);
        setDemoMessage(data.message || '');
        setPortalsSurveyed(data.portalsSurveyed || []);

        // Persist last searched role and results so user never has to re-search from scratch
        try {
          localStorage.setItem('ascent_radar_last_role', trimmedQuery);
          localStorage.setItem('ascent_radar_last_location', trimmedLocation);
          localStorage.setItem('ascent_radar_last_remote', String(remote));
          localStorage.setItem('ascent_radar_cached_jobs', JSON.stringify(returnedJobs));
          sessionStorage.setItem('ascent_radar_cached_role', trimmedQuery);
          sessionStorage.setItem('ascent_radar_cached_location', trimmedLocation);
          sessionStorage.setItem('ascent_radar_cached_remote', String(remote));
          sessionStorage.setItem('ascent_radar_cached_jobs', JSON.stringify(returnedJobs));
        } catch {}
      } else {
        setJobs([]);
      }
    } catch (err) {
      console.error('Failed to fetch radar jobs:', err);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleQuery.trim()) {
      setJobs([]);
      setSearchedRole('');
      setSearchedLocation(locationQuery.trim());
      try {
        localStorage.removeItem('ascent_radar_last_role');
        localStorage.removeItem('ascent_radar_cached_jobs');
        sessionStorage.removeItem('ascent_radar_cached_role');
        sessionStorage.removeItem('ascent_radar_cached_jobs');
      } catch {}
      return;
    }
    fetchRadarJobs(roleQuery.trim(), locationQuery.trim(), remoteOnly);
  };

  const handleToggleSuggestedRole = (tag: string) => {
    const isCurrentlyChecked = 
      searchedRole.trim().toLowerCase() === tag.toLowerCase() && 
      roleQuery.trim().toLowerCase() === tag.toLowerCase() && 
      jobs.length > 0;

    if (isCurrentlyChecked) {
      setRoleQuery('');
      setSearchedRole('');
      setJobs([]);
      try {
        localStorage.removeItem('ascent_radar_last_role');
        localStorage.removeItem('ascent_radar_cached_jobs');
        sessionStorage.removeItem('ascent_radar_cached_role');
        sessionStorage.removeItem('ascent_radar_cached_jobs');
      } catch {}
    } else {
      setRoleQuery(tag);
      try {
        localStorage.setItem('ascent_radar_last_role', tag);
        sessionStorage.setItem('ascent_radar_cached_role', tag);
      } catch {}
      fetchRadarJobs(tag, locationQuery, remoteOnly);
    }
  };

  const handleToggleSaveJob = (job: RadarJob) => {
    const { jobs: nextSaved } = toggleSavedJob({
      id: getSavedJobKey(job),
      title: job.title,
      company: job.company,
      location: job.location,
      via: job.via,
      description: job.description,
      keyPoints: job.keyPoints,
      postedAt: job.postedAt,
      scheduleType: job.scheduleType,
      experienceLevels: job.experienceLevels,
      employmentType: job.employmentType,
      salary: job.salary,
      applyLink: job.applyLink,
      thumbnail: job.thumbnail,
      matchScore: job.matchScore,
      matchRationale: job.matchRationale,
      topMatches: job.topMatches,
    });
    setSavedJobs(nextSaved);
  };

  // 1-Click Tailor CV: transfers role info directly into Tailoring workspace
  const handleTailorForJob = (job: RadarJob) => {
    if (isBlockedJob(job)) {
      alert('This posting has been flagged and blocked as an unverified/scam source.');
      return;
    }
    try {
      const payload = {
        jobTitle: job.title,
        company: job.company,
        jobDescription: job.description,
        applyLink: job.applyLink
      };
      sessionStorage.setItem('ascent_import_job', JSON.stringify(payload));
      router.push('/tailor?import=radar');
    } catch (err) {
      console.error('Error initiating tailoring import:', err);
      router.push('/tailor');
    }
  };

  // Auto scan based on resume using AI role & domain extraction
  const handleScanFromCV = async () => {
    const activeCv = resumeText || (typeof window !== 'undefined' ? localStorage.getItem('ascent_master_resume') || '' : '');
    if (!activeCv) {
      setIsQuickUploadOpen(true);
      return;
    }
    await handleScanFromCVWithText(activeCv);
  };

  const handleScanFromCVWithText = async (cvText: string) => {
    setIsExtractingRoles(true);
    try {
      const res = await fetch('/api/radar/extract-roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: cvText })
      });

      if (res.ok) {
        const data = await res.json();
        const primary = data.primaryRole || 'Strategic Consultant';
        const suggestions = data.suggestedRoles && data.suggestedRoles.length > 0 
          ? data.suggestedRoles 
          : [primary];
        const domain = data.domain || null;

        setRoleQuery(primary);
        setSuggestedRoles(suggestions);
        setDetectedDomain(domain);

        try {
          localStorage.setItem('ascent_radar_last_role', primary);
          sessionStorage.setItem('ascent_radar_cached_role', primary);
          localStorage.setItem('ascent_radar_suggested_roles', JSON.stringify(suggestions));
          if (domain) localStorage.setItem('ascent_radar_domain', domain);
        } catch {}

        fetchRadarJobs(primary, locationQuery, remoteOnly, cvText);
      } else {
        alert('Could not extract roles from CV. Please try searching manually.');
      }
    } catch (err) {
      console.error('Error extracting roles from CV:', err);
      alert('Network error while analyzing CV with AI.');
    } finally {
      setIsExtractingRoles(false);
    }
  };

  const toggleExperienceLevel = (level: ExperienceLevel) => {
    setSelectedExperienceLevels((prev) => {
      const next = prev.includes(level) ? prev.filter((item) => item !== level) : [...prev, level];
      try {
        localStorage.setItem('ascent_radar_experience_levels', JSON.stringify(next));
        sessionStorage.setItem('ascent_radar_experience_levels', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleEmploymentType = (empType: EmploymentType) => {
    setSelectedEmploymentTypes((prev) => {
      const next = prev.includes(empType) ? prev.filter((item) => item !== empType) : [...prev, empType];
      try {
        localStorage.setItem('ascent_radar_employment_types', JSON.stringify(next));
        sessionStorage.setItem('ascent_radar_employment_types', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearJobFilters = () => {
    setSelectedExperienceLevels([]);
    setSelectedEmploymentTypes([]);
    try {
      localStorage.removeItem('ascent_radar_experience_levels');
      localStorage.removeItem('ascent_radar_employment_types');
      sessionStorage.removeItem('ascent_radar_experience_levels');
      sessionStorage.removeItem('ascent_radar_employment_types');
    } catch {}
  };

  const unblockedJobs = jobs.filter((j) => !isBlockedJob(j));
  const filteredJobs = unblockedJobs.filter((j) =>
    matchesJobFilters(j, selectedExperienceLevels, selectedEmploymentTypes)
  );
  const hasActiveFilters = selectedExperienceLevels.length > 0 || selectedEmploymentTypes.length > 0;
  const hiddenByFiltersCount = unblockedJobs.length - filteredJobs.length;

  const filterGroups: Array<{
    label: string;
    options: readonly string[];
    selected: readonly string[];
    onToggle: (value: string) => void;
    activeClass: string;
    checkboxClass: string;
  }> = [
    {
      label: 'Experience Level',
      options: EXPERIENCE_LEVELS,
      selected: selectedExperienceLevels,
      onToggle: (val) => toggleExperienceLevel(val as ExperienceLevel),
      activeClass: 'bg-indigo-50 text-indigo-700 border-indigo-300 font-bold shadow-xs ring-1 ring-indigo-200',
      checkboxClass: 'bg-indigo-600 border-indigo-600 text-white',
    },
    {
      label: 'Employment Type',
      options: EMPLOYMENT_TYPES,
      selected: selectedEmploymentTypes,
      onToggle: (val) => toggleEmploymentType(val as EmploymentType),
      activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold shadow-xs ring-1 ring-emerald-200',
      checkboxClass: 'bg-emerald-600 border-emerald-600 text-white',
    },
  ];

  const handleQuickUploadSuccess = (extractedText: string) => {
    setResumeText(extractedText);
    setHasMasterResume(true);

    const targetRole = searchedRole || roleQuery;
    if (targetRole) {
      // Re-fetch and score the active search with the new CV in-place
      fetchRadarJobs(targetRole, searchedLocation || locationQuery, remoteOnly, extractedText);
    } else {
      // If no query searched yet, automatically extract roles and scan
      handleScanFromCVWithText(extractedText);
    }
  };

  return (
    <div className="max-w-7xl 2xl:max-w-[1600px] w-full mx-auto space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600">
              <Radar className="h-6 w-6 animate-spin-slow" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Smart Job Radar
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              SerpAPI + Google Jobs
            </span>
          </div>
          <p className="text-slate-500 text-sm max-w-3xl leading-relaxed">
            Live opportunity scanner aggregating active listings from LinkedIn, Indeed, Greenhouse, and company career pages. Evaluated with AI fit scoring against your Master CV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScanFromCV}
          disabled={isExtractingRoles || loading}
          className="flex items-center justify-center gap-2.5 px-5 py-2.5 sm:py-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:via-indigo-800 hover:to-violet-800 text-white rounded-xl shadow-md hover:shadow-lg hover:shadow-indigo-500/25 font-bold text-sm sm:text-base transition-all w-full sm:w-auto flex-shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed border border-indigo-400/30 ring-2 ring-indigo-500/20"
          title={hasMasterResume ? "Intelligently analyze your CV with AI to scan target roles in your specific domain" : "Upload your Master CV to auto-scan matching roles with AI"}
        >
          {isExtractingRoles ? (
            <>
              <Sparkles className="h-5 w-5 animate-spin text-amber-300" />
              <span>Analyzing CV with AI...</span>
            </>
          ) : (
            <>
              <Zap className="h-5 w-5 text-amber-300 fill-amber-300 animate-pulse" />
              <span>Auto-Scan for My CV</span>
            </>
          )}
        </button>
      </div>

      {/* Demo Notice Banner if SerpAPI key is not configured or no live results returned */}
      {isDemo && (
        <div className="p-4 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs">
          <Info className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed space-y-1">
            <p className="font-bold">{!hasApiKey ? 'SerpAPI Setup' : 'Search Notice'}</p>
            <p>{demoMessage}</p>
            {!hasApiKey && (
              <p className="text-[11px] text-amber-700">
                To activate real-time web searches, add <code className="px-1.5 py-0.5 bg-amber-100/80 rounded font-mono font-bold">SERPAPI_API_KEY</code> in your <code className="px-1.5 py-0.5 bg-amber-100/80 rounded font-mono font-bold">.env</code> file (or in Vercel Environment Variables).
              </p>
            )}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <form onSubmit={handleSearch} className="bg-white p-4 sm:p-5 rounded-xl border border-slate-300 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Role Query Input */}
          <div className="md:col-span-6 space-y-1.5">
            <label htmlFor="radar-role-input" className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-indigo-700" />
              <span>Target Role / Job Title</span>
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="radar-role-input"
                type="text"
                value={roleQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setRoleQuery(val);
                  try {
                    localStorage.setItem('ascent_radar_last_role', val);
                  } catch {}
                }}
                placeholder="e.g. Product Manager, Data Scientist, AI Engineer..."
                className="w-full pl-10 pr-9 py-2.5 text-base md:text-sm font-semibold text-slate-950 placeholder:text-slate-500 placeholder:font-normal bg-white border-2 border-slate-300 rounded-lg outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 shadow-2xs transition-all"
              />
              {roleQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setRoleQuery('');
                    setJobs([]);
                    setSearchedRole('');
                    try {
                      localStorage.removeItem('ascent_radar_last_role');
                      localStorage.removeItem('ascent_radar_cached_jobs');
                      sessionStorage.removeItem('ascent_radar_cached_role');
                      sessionStorage.removeItem('ascent_radar_cached_jobs');
                    } catch {}
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
                  title="Clear input"
                  aria-label="Clear role input"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Location Input */}
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="radar-location-input" className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-indigo-700" />
              <span>Location</span>
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="radar-location-input"
                type="text"
                value={locationQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocationQuery(val);
                  try {
                    localStorage.setItem('ascent_radar_last_location', val);
                  } catch {}
                }}
                placeholder="e.g. Singapore, Remote, London..."
                className="w-full pl-10 pr-9 py-2.5 text-base md:text-sm font-semibold text-slate-950 placeholder:text-slate-500 placeholder:font-normal bg-white border-2 border-slate-300 rounded-lg outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 shadow-2xs transition-all"
              />
              {locationQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setLocationQuery('');
                    try {
                      localStorage.removeItem('ascent_radar_last_location');
                      sessionStorage.removeItem('ascent_radar_cached_location');
                    } catch {}
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
                  title="Clear location"
                  aria-label="Clear location input"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Search Button */}
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={loading || isExtractingRoles || !roleQuery.trim()}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 h-[42px] shadow-sm"
            >
              {loading ? (
                <>
                  <Radar className="h-4 w-4 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Scan Radar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* AI Suggested Roles from CV Analysis */}
        {suggestedRoles.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1 flex-nowrap md:flex-wrap pt-2 border-t border-slate-100 text-xs">
            <span className="font-semibold text-indigo-800 flex items-center gap-1.5 bg-indigo-50/90 px-2.5 py-1 rounded-md border border-indigo-200/70 flex-shrink-0">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>{detectedDomain ? `Target Roles (${detectedDomain}):` : 'AI Suggested Roles:'}</span>
            </span>
            {suggestedRoles.map((tag) => {
              const isSuggestedChecked = 
                searchedRole.trim().toLowerCase() === tag.toLowerCase() && 
                roleQuery.trim().toLowerCase() === tag.toLowerCase() && 
                jobs.length > 0;

              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleToggleSuggestedRole(tag)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer flex-shrink-0 ${
                    isSuggestedChecked
                      ? 'bg-indigo-600 text-white border-indigo-600 font-bold shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                    isSuggestedChecked 
                      ? 'bg-white border-white text-indigo-600' 
                      : 'border-slate-300 bg-white'
                  }`}>
                    {isSuggestedChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* LinkedIn-Style Experience Level, Employment Type & Remote Filters */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-x-6 gap-y-2 flex-wrap">
              {filterGroups.map((group) => (
                <div key={group.label} className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 -mx-1 px-1 flex-nowrap md:flex-wrap">
                  <span className="font-semibold text-slate-700 flex items-center gap-1 flex-shrink-0 mr-0.5">
                    {group.label}:
                  </span>
                  {group.options.map((option) => {
                    const isChecked = group.selected.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => group.onToggle(option)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer flex-shrink-0 ${
                          isChecked
                            ? group.activeClass
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                          isChecked ? group.checkboxClass : 'bg-white border-slate-300'
                        }`}>
                          {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 flex-shrink-0 self-start lg:self-center">
              <label className="flex items-center gap-2 cursor-pointer select-none flex-shrink-0">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => {
                    const nextRemote = e.target.checked;
                    setRemoteOnly(nextRemote);
                    try {
                      localStorage.setItem('ascent_radar_last_remote', String(nextRemote));
                      sessionStorage.setItem('ascent_radar_cached_remote', String(nextRemote));
                    } catch {}
                    if (searchedRole.trim()) {
                      fetchRadarJobs(searchedRole, locationQuery, nextRemote);
                    }
                  }}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-medium text-slate-700">Remote / Flexible only</span>
              </label>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearJobFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-700 cursor-pointer flex-shrink-0"
                >
                  <X className="h-3 w-3" />
                  <span>Clear filters</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* View Switcher: Search Results vs Saved Jobs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('results')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'results'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Radar className="h-3.5 w-3.5" />
            <span>Search Results</span>
            {searchedRole && !loading && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'results' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/80 text-slate-600'
              }`}>
                {filteredJobs.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${activeTab === 'saved' && savedJobs.length > 0 ? 'fill-indigo-600 text-indigo-600' : ''}`} />
            <span>Saved Jobs</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'saved'
                ? 'bg-indigo-100 text-indigo-700'
                : savedJobs.length > 0
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-200/80 text-slate-600'
            }`}>
              {savedJobs.length}
            </span>
          </button>
        </div>

        {activeTab === 'saved' && savedJobs.length > 0 && (
          <p className="text-xs text-slate-500">
            Bookmarked jobs are saved locally and can be pulled straight into{' '}
            <button
              type="button"
              onClick={() => router.push('/tailor')}
              className="text-indigo-600 hover:text-indigo-800 font-semibold underline cursor-pointer"
            >
              Tailoring &amp; ATS
            </button>
            .
          </p>
        )}
      </div>

      {/* Results Header */}
      {activeTab === 'results' && (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          {loading ? (
            <span>
              Scanning radar for <strong>"{searchedRole || roleQuery}"</strong> in <strong>{searchedLocation || locationQuery || 'Anywhere'}</strong>...
            </span>
          ) : searchedRole && unblockedJobs.length > 0 ? (
            <span>
              Showing <strong>{filteredJobs.length}</strong>
              {hasActiveFilters && hiddenByFiltersCount > 0 ? ` of ${unblockedJobs.length}` : ''} active opportunities for <strong>"{searchedRole}"</strong> in <strong>{searchedLocation || 'Anywhere'}</strong>
              {hasActiveFilters && hiddenByFiltersCount > 0 && (
                <span className="text-slate-400"> ({hiddenByFiltersCount} filtered out)</span>
              )}
            </span>
          ) : searchedRole && unblockedJobs.length === 0 ? (
            <span>
              Showing <strong>0</strong> active opportunities for <strong>"{searchedRole}"</strong> in <strong>{searchedLocation || 'Anywhere'}</strong>
            </span>
          ) : (
            <span>
              Showing <strong>0</strong> active opportunities
            </span>
          )}
          {filteredJobs.length > 1 && !loading && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50/90 text-indigo-700 border border-indigo-200/80 font-semibold text-[11px]">
              <ArrowDownWideNarrow className="h-3 w-3 text-indigo-600" />
              Highest Match on Top
            </span>
          )}
          {/* Portal source badges — shown when live API returned portal-targeted results */}
          {portalsSurveyed.length > 0 && jobs.length > 0 && !loading && !isDemo && (
            <span className="inline-flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 text-[11px]">Sources:</span>
              {(['LinkedIn', 'Indeed', ...portalsSurveyed]).map(p => (
                <span
                  key={p}
                  className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium"
                >
                  {p}
                </span>
              ))}
            </span>
          )}
        </div>
        {hasMasterResume ? (
          <span className="text-indigo-600 font-semibold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            AI Fit Score matched against your Master CV
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setIsQuickUploadOpen(true)}
            className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>Upload CV to reveal AI fit scores →</span>
          </button>
        )}
      </div>
      )}

      {/* Prominent CTA Banner for users scanning without a CV yet */}
      {activeTab === 'results' && !hasMasterResume && jobs.length > 0 && !loading && (
        <div className="p-4 bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 rounded-xl border border-indigo-200 text-indigo-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-lg flex-shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-slate-900">
                Scanned {jobs.length} live opportunities!
              </p>
              <p className="text-xs text-slate-600">
                Upload your CV to calculate instant AI match scores, transferable skills, and tailored recommendations across all scanned roles.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsQuickUploadOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all whitespace-nowrap self-start sm:self-center flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Upload CV & Score</span>
          </button>
        </div>
      )}

      {/* Jobs Feed Grid */}
      <div className="space-y-4">
        {activeTab === 'saved' ? (
          savedJobs.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="h-14 w-14 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Bookmark className="h-7 w-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-lg font-bold text-slate-800">No Saved Jobs Yet</h4>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Click <strong>Save</strong> on any job card in Search Results to bookmark it for later and pull it straight into Tailoring without copying and pasting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('results')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Radar className="h-3.5 w-3.5" />
                <span>Browse Search Results</span>
              </button>
            </div>
          ) : (
            savedJobs.map((job) => {
              const keyPoints = job.keyPoints && job.keyPoints.length > 0
                ? job.keyPoints
                : extractJobKeyPoints(job.description, 4);
              const classified =
                job.experienceLevels !== undefined && job.employmentType !== undefined
                  ? { experienceLevels: job.experienceLevels, employmentType: job.employmentType }
                  : classifyJob(job);
              const sourceLabel = (job.via || 'Job Board').replace(/^via\s*/i, '');
              const isInPipeline = savedJobIds.has(`${job.title}-${job.company}`);
              const score = job.matchScore || 70;
              const scoreColor = score >= 80
                ? 'bg-blue-50 text-blue-900 border-blue-200'
                : score >= 65
                ? 'bg-indigo-50 text-indigo-900 border-indigo-200'
                : 'bg-amber-50 text-amber-950 border-amber-300';
              const matchTier = score >= 80 ? 'High Fit' : score >= 65 ? 'Good Fit' : 'Transferable';
              const savedDateLabel = job.savedAt
                ? new Date(job.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                : '';

              return (
                <div
                  key={job.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all p-5 space-y-4 group relative"
                >
                  {/* Header Row: Title, Company, Match Score */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {job.title}
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {job.via}
                        </span>
                        {savedDateLabel && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                            <BookmarkCheck className="h-3 w-3" />
                            <span>Saved {savedDateLabel}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 text-xs text-slate-600 font-medium flex-wrap">
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-slate-500" />
                          <strong>{(!job.company || job.company === 'Target Company' || job.company.trim() === '') ? 'Not Provided' : job.company}</strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="flex items-center gap-1 text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-slate-500" />
                          {job.location}
                        </span>
                        {job.postedAt && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 text-slate-500 text-[11px]">
                              <Clock className="h-3.5 w-3.5" />
                              {job.postedAt}
                            </span>
                          </>
                        )}
                        <span className="text-slate-300">•</span>
                        <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border ${
                          classified.employmentType === 'Internship' || classified.employmentType === 'Contract'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}>
                          {classified.employmentType}
                        </span>
                        {classified.experienceLevels.map((lvl) => (
                          <span
                            key={lvl}
                            className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80"
                          >
                            {lvl}
                          </span>
                        ))}
                      </div>
                    </div>

                    {job.matchScore && (
                      <div className="flex items-center gap-2 self-start flex-shrink-0">
                        <div className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${scoreColor}`}>
                          <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="text-xs font-black tracking-tight block">
                            {score}% Match • {matchTier}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {job.matchRationale && (
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 text-xs space-y-2">
                      <p className="text-slate-700 leading-relaxed italic">
                        &ldquo;{job.matchRationale}&rdquo;
                      </p>
                      {job.topMatches && job.topMatches.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Key Alignments:
                          </span>
                          {job.topMatches.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-semibold text-slate-700 shadow-2xs"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {job.salary && (
                    <div className="flex items-center gap-1.5 text-xs text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md w-fit font-medium">
                      <DollarSign className="h-3.5 w-3.5 text-blue-700" />
                      <span>Reported Salary: <strong>{job.salary}</strong></span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Key Points
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
                      {keyPoints.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    {job.applyLink && (
                      <div className="pt-0.5">
                        <a
                          href={job.applyLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                        >
                          <span>View original post on {sourceLabel} for full details</span>
                          <ExternalLink className="h-3 w-3 flex-shrink-0" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Action Footer Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleTailorForJob(job)}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors cursor-pointer min-h-[40px] sm:min-h-[36px]"
                        title="Pull this saved job directly into Tailor & ATS Scorecard"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isInPipeline ? 'Re-tailor CV for this Role' : 'Tailor CV for this Role'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSaveJob(job)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-slate-100 text-indigo-700 hover:text-slate-700 border border-indigo-200 hover:border-slate-300 transition-colors cursor-pointer flex-shrink-0 min-h-[40px] sm:min-h-[36px]"
                        title="Remove from Saved Jobs"
                      >
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>

                      {isInPipeline && (
                        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200 flex-shrink-0 min-h-[40px] sm:min-h-[36px]">
                          <Check className="h-3.5 w-3.5 text-blue-700" />
                          <span>In Pipeline</span>
                        </span>
                      )}
                    </div>

                    {job.applyLink && (
                      <a
                        href={job.applyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2 px-3 sm:py-1.5 sm:px-2 rounded-lg bg-slate-50 hover:bg-slate-100 sm:bg-transparent sm:hover:bg-transparent border border-slate-200 sm:border-transparent text-xs text-slate-700 sm:text-slate-500 hover:text-slate-900 sm:hover:text-slate-800 font-semibold sm:font-medium transition-colors min-h-[40px] sm:min-h-0 w-full sm:w-auto text-center"
                        title={`Open job posting on ${job.via}`}
                      >
                        <span>Apply on {sourceLabel}</span>
                        <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )
        ) : loading && jobs.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-200 space-y-3">
            <Radar className="h-10 w-10 text-indigo-600 mx-auto animate-spin" />
            <h4 className="text-base font-bold text-slate-700">Scanning Radar...</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Gathering active listings and evaluating AI fit scores.
            </p>
          </div>
        ) : jobs.length === 0 && !loading ? (
          <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Radar className="h-7 w-7 animate-spin-slow" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h4 className="text-lg font-bold text-slate-800">
                {searchedRole ? 'No Postings Detected' : 'Start Your Search on Radar'}
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                {searchedRole 
                  ? 'Try adjusting your target role or location keywords to broaden the radar scan.' 
                  : 'Scan live job postings across LinkedIn, Indeed, and Google Jobs without needing a CV first. Enter your target job title above or auto-scan with your CV.'}
              </p>
            </div>
            {!searchedRole && (
              <div className="pt-1 text-xs text-slate-400 flex items-center justify-center gap-2">
                <span>Have a CV ready?</span>
                <button
                  type="button"
                  onClick={handleScanFromCV}
                  disabled={isExtractingRoles || loading}
                  className="text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                >
                  Auto-Scan with My CV →
                </button>
              </div>
            )}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="h-12 w-12 mx-auto rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Filter className="h-6 w-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h4 className="text-base font-bold text-slate-800">
                No Scanned Roles Match Your Active Filters
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                All {unblockedJobs.length} scanned {unblockedJobs.length === 1 ? 'opportunity was' : 'opportunities were'} hidden by your Experience Level or Employment Type filters.
              </p>
            </div>
            <button
              type="button"
              onClick={clearJobFilters}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset Filters ({unblockedJobs.length} available)</span>
            </button>
          </div>
        ) : (
          filteredJobs.map((job) => {
            const keyPoints = job.keyPoints && job.keyPoints.length > 0
              ? job.keyPoints
              : extractJobKeyPoints(job.description, 4);
            const classified =
              job.experienceLevels !== undefined && job.employmentType !== undefined
                ? { experienceLevels: job.experienceLevels, employmentType: job.employmentType }
                : classifyJob(job);
            const sourceLabel = (job.via || 'Job Board').replace(/^via\s*/i, '');
            const isSaved = savedJobIds.has(`${job.title}-${job.company}`);
            const score = job.matchScore || 70;

            const scoreColor = score >= 80 
              ? 'bg-blue-50 text-blue-900 border-blue-200' 
              : score >= 65 
              ? 'bg-indigo-50 text-indigo-900 border-indigo-200' 
              : 'bg-amber-50 text-amber-950 border-amber-300';

            const matchTier = score >= 80 
              ? 'High Fit' 
              : score >= 65 
              ? 'Good Fit' 
              : 'Transferable';

            return (
              <div 
                key={job.id} 
                className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all p-5 space-y-4 group relative"
              >
                {/* Header Row: Title, Company, Match Score */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {job.title}
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {job.via}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 text-xs text-slate-600 font-medium flex-wrap">
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-slate-500" />
                        <strong>{(!job.company || job.company === 'Target Company' || job.company.trim() === '') ? 'Not Provided' : job.company}</strong>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-500" />
                        {job.location}
                      </span>
                      {job.postedAt && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="flex items-center gap-1 text-slate-500 text-[11px]">
                            <Clock className="h-3.5 w-3.5" />
                            {job.postedAt}
                          </span>
                        </>
                      )}
                      <span className="text-slate-300">•</span>
                      <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border ${
                        classified.employmentType === 'Internship' || classified.employmentType === 'Contract'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}>
                        {classified.employmentType}
                      </span>
                      {classified.experienceLevels.map((lvl) => (
                        <span
                          key={lvl}
                          className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80"
                        >
                          {lvl}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* AI Fit Match Badge */}
                  <div className="flex items-center gap-2 self-start flex-shrink-0">
                    {hasMasterResume ? (
                      <div className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${scoreColor}`}>
                        <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
                        <div className="text-left">
                          <span className="text-xs font-black tracking-tight block">
                            {score}% Match • {matchTier}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsQuickUploadOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/90 hover:bg-indigo-100 text-indigo-700 transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold shadow-2xs group/btn"
                        title="Upload your CV to reveal AI fit score"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600 group-hover/btn:rotate-12 transition-transform" />
                        <span>Score with My CV</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Match Rationale & Top Skills */}
                {hasMasterResume && job.matchRationale ? (
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 text-xs space-y-2">
                    <p className="text-slate-700 leading-relaxed italic">
                      "{job.matchRationale}"
                    </p>
                    {job.topMatches && job.topMatches.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Key Alignments:
                        </span>
                        {job.topMatches.map((skill, idx) => (
                          <span 
                            key={idx} 
                            className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-semibold text-slate-700 shadow-2xs"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : !hasMasterResume ? (
                  <div className="p-3 bg-indigo-50/40 rounded-lg border border-indigo-100 text-xs flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-slate-600 text-xs">
                      Want to see your transferable skill match and personalized AI fit score?
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsQuickUploadOpen(true)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Score against my CV</span>
                      <span>→</span>
                    </button>
                  </div>
                ) : null}

                {/* Detected Salary (if available) */}
                {job.salary && (
                  <div className="flex items-center gap-1.5 text-xs text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md w-fit font-medium">
                    <DollarSign className="h-3.5 w-3.5 text-blue-700" />
                    <span>Reported Salary: <strong>{job.salary}</strong></span>
                  </div>
                )}

                {/* Concise Role Key Points & Original Post Link */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Key Points
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
                    {keyPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {job.applyLink && (
                    <div className="pt-0.5">
                      <a
                        href={job.applyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                      >
                        <span>View original post on {sourceLabel} for full details</span>
                        <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Action Footer Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                  {/* Primary 1-Click Action: Tailor CV & Save Bookmark */}
                  <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleTailorForJob(job)}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors cursor-pointer min-h-[40px] sm:min-h-[36px]"
                      title="Pre-fill this job description into Tailor & ATS Scorecard"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isSaved ? 'Re-tailor CV for this Role' : 'Tailor CV for this Role'}</span>
                    </button>

                    {(() => {
                      const isBookmarked = isJobBookmarked(savedJobs, job);
                      return (
                        <button
                          type="button"
                          onClick={() => handleToggleSaveJob(job)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex-shrink-0 min-h-[40px] sm:min-h-[36px] ${
                            isBookmarked
                              ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-300'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                          title={isBookmarked ? 'Remove from Saved Jobs' : 'Save job to revisit later or pull into Tailoring'}
                        >
                          {isBookmarked ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5 text-indigo-600" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5 text-slate-500" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      );
                    })()}

                    {isSaved && (
                      <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200 flex-shrink-0 min-h-[40px] sm:min-h-[36px]">
                        <Check className="h-3.5 w-3.5 text-blue-700" />
                        <span>In Pipeline</span>
                      </span>
                    )}
                  </div>

                  {/* Direct External Link to Apply on Source */}
                  {job.applyLink && (
                    <a
                      href={job.applyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 px-3 sm:py-1.5 sm:px-2 rounded-lg bg-slate-50 hover:bg-slate-100 sm:bg-transparent sm:hover:bg-transparent border border-slate-200 sm:border-transparent text-xs text-slate-700 sm:text-slate-500 hover:text-slate-900 sm:hover:text-slate-800 font-semibold sm:font-medium transition-colors min-h-[40px] sm:min-h-0 w-full sm:w-auto text-center"
                      title={`Open job posting on ${job.via}`}
                    >
                      <span>Apply on {sourceLabel}</span>
                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      {/* Quick CV Upload & In-Place Scoring Modal */}
      <QuickUploadModal
        isOpen={isQuickUploadOpen}
        onClose={() => setIsQuickUploadOpen(false)}
        onSuccess={handleQuickUploadSuccess}
        title="Score Jobs with Your CV"
        subtitle="Upload your CV to calculate instant AI match scores and uncover transferable skill alignments without leaving your search."
      />
    </div>
  );
}
