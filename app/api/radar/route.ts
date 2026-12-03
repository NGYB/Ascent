import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { isBlockedJob } from '@/lib/job-blocklist';
import { extractJobKeyPoints } from '@/lib/job-summary';
import {
  classifyJob,
  matchesJobFilters,
  type ExperienceLevel,
  type EmploymentType,
} from '@/lib/job-filters';

export const maxDuration = 60;

interface SerpJob {
  title: string;
  company_name: string;
  location: string;
  via?: string;
  description?: string;
  job_id?: string;
  thumbnail?: string;
  detected_extensions?: {
    posted_at?: string;
    schedule_type?: string;
    salary?: string;
  };
  extensions?: string[];
  apply_options?: Array<{
    title: string;
    link: string;
  }>;
  related_links?: Array<{
    link: string;
    text: string;
  }>;
}

// Job portals to fan-out to when a SerpAPI key is available.
// Each entry drives a separate Google Jobs query so results from these
// platforms are reliably surfaced even when Google ranks them lower.
const PORTAL_TARGETS = [
  { label: 'JobStreet',          site: 'jobstreet.com' },
  { label: 'eFinancialCareers', site: 'efinancialcareers.com' },
  { label: 'MyCareersFuture',   site: 'mycareersfuture.gov.sg' },
] as const;

// Infer locale/geo hints from the search location string.
// Returns SerpAPI `gl` (country) and `hl` (language) values.
function inferLocale(loc: string): { gl: string; hl: string } {
  const l = loc.toLowerCase();
  if (l.includes('singapore') || l === 'sg') return { gl: 'sg', hl: 'en' };
  if (l.includes('malaysia') || l === 'my')  return { gl: 'my', hl: 'en' };
  if (l.includes('australia') || l === 'au') return { gl: 'au', hl: 'en' };
  if (l.includes('hong kong') || l === 'hk') return { gl: 'hk', hl: 'en' };
  if (l.includes('india') || l === 'in')     return { gl: 'in', hl: 'en' };
  if (l.includes('united kingdom') || l.includes(' uk') || l === 'uk') return { gl: 'gb', hl: 'en' };
  // Default — let Google Jobs decide
  return { gl: '', hl: 'en' };
}

export async function POST(req: NextRequest) {
  try {
    const {
      query,
      location,
      remoteOnly,
      resumeText,
      experienceLevels = [],
      employmentTypes = [],
    } = await req.json();

    const activeExpFilters: ExperienceLevel[] = Array.isArray(experienceLevels) ? experienceLevels : [];
    const activeEmpFilters: EmploymentType[] = Array.isArray(employmentTypes) ? employmentTypes : [];

    const searchQuery = (query || 'Product Manager').trim();
    const searchLocation = (location || '').trim();

    const serpApiKey = process.env.SERPAPI_API_KEY;

    let jobs: Array<any> = [];
    let isDemo = false;
    let message = '';

    let hasApiKey = Boolean(serpApiKey && serpApiKey !== 'your-serpapi-api-key-here');

    if (!hasApiKey) {
      isDemo = true;
      message = 'SerpAPI key not configured in .env or Vercel Environment Variables. Displaying curated sample radar results.';
      jobs = getDemoJobs(searchQuery, searchLocation);
    } else {
      try {
        // Formulate natural language query for Google Jobs (e.g. "Product Manager in Singapore")
        // Google Jobs engine reliably parses locations inside the query text, whereas a separate `location` parameter often returns 0 results outside the US.
        let fullQuery = searchQuery;
        if (searchLocation && !fullQuery.toLowerCase().includes(searchLocation.toLowerCase())) {
          fullQuery = `${fullQuery} in ${searchLocation}`;
        }
        if (remoteOnly && !fullQuery.toLowerCase().includes('remote')) {
          fullQuery = `${fullQuery} remote`;
        }

        const { gl, hl } = inferLocale(searchLocation);

        const buildUrl = (q: string, extraParams?: Record<string, string>) => {
          const u = new URL('https://serpapi.com/search.json');
          u.searchParams.set('engine', 'google_jobs');
          u.searchParams.set('q', q);
          u.searchParams.set('hl', hl);
          if (gl) u.searchParams.set('gl', gl);
          u.searchParams.set('api_key', serpApiKey!);
          if (extraParams) {
            for (const [k, v] of Object.entries(extraParams)) {
              u.searchParams.set(k, v);
            }
          }
          return u.toString();
        };

        // Helper: safe fetch → jobs array
        const fetchJobs = async (url: string): Promise<SerpJob[]> => {
          try {
            const r = await fetch(url, { next: { revalidate: 300 } });
            if (!r.ok) return [];
            const d = await r.json();
            return d.jobs_results || [];
          } catch {
            return [];
          }
        };

        // Helper: deduplicate jobs by normalised title + company key
        const dedupeKey = (j: SerpJob) =>
          `${(j.title || '').toLowerCase().trim()}|${(j.company_name || '').toLowerCase().trim()}`;

        // ── Main query ──────────────────────────────────────────────────────
        let serpRes = await fetch(buildUrl(fullQuery), {
          next: { revalidate: 300 }
        });

        let serpData: any = {};
        if (serpRes.ok) {
          serpData = await serpRes.json();
        }

        // If no jobs returned with "in [Location]", retry with "[Role] [Location]"
        let mainJobs: SerpJob[] = serpData.jobs_results || [];
        if (mainJobs.length === 0 && searchLocation) {
          mainJobs = await fetchJobs(buildUrl(`${searchQuery} ${searchLocation}`));
        }

        // ── Portal fan-out: parallel queries targeting specific job portals ──
        // Runs concurrently with the main query result post-processing.
        // Each portal query uses `site:` to bias Google Jobs toward that source.
        const portalResults = await Promise.allSettled(
          PORTAL_TARGETS.map(({ site }) =>
            fetchJobs(buildUrl(`${fullQuery} site:${site}`))
          )
        );

        // Merge: main first (highest relevance), then portal results
        const seen = new Set<string>();
        const rawJobs: SerpJob[] = [];

        for (const j of mainJobs) {
          const k = dedupeKey(j);
          if (!seen.has(k)) { seen.add(k); rawJobs.push(j); }
        }
        for (const result of portalResults) {
          if (result.status === 'fulfilled') {
            for (const j of result.value) {
              const k = dedupeKey(j);
              if (!seen.has(k)) { seen.add(k); rawJobs.push(j); }
            }
          }
        }

        // Filter out fraudulent, scam, or data-harvesting job postings (e.g. trabajo.org)
        const validRawJobs = rawJobs.filter(j => !isBlockedJob(j));

        if (validRawJobs.length === 0) {
          isDemo = true;
          message = rawJobs.length > 0 
            ? 'Results from suspicious or unverified job aggregators were filtered out. Showing sample opportunities.'
            : `No live Google Jobs found for "${fullQuery}". Showing sample opportunities. Try broadening your keywords.`;
          jobs = getDemoJobs(searchQuery, searchLocation).filter(j => !isBlockedJob(j));
        } else {
          isDemo = false;
          jobs = validRawJobs
            .map((j, idx) => {
              const directApply = j.apply_options?.[0]?.link || j.related_links?.[0]?.link || '';
              return {
                id: j.job_id || `serp-${idx}-${Date.now()}`,
                title: j.title || 'Untitled Role',
                company: j.company_name || 'Not Provided',
                location: j.location || searchLocation || 'Remote / Flexible',
                via: j.via || 'via Job Board',
                description: j.description || 'No description provided.',
                postedAt: j.detected_extensions?.posted_at || j.extensions?.[0] || 'Recently',
                scheduleType: j.detected_extensions?.schedule_type || j.extensions?.[1] || 'Full-time',
                salary: j.detected_extensions?.salary || undefined,
                applyLink: directApply,
                thumbnail: j.thumbnail || undefined
              };
            })
            .filter(j => !isBlockedJob(j));
        }
      } catch (fetchErr: any) {
        console.error('Failed to call SerpAPI:', fetchErr);
        isDemo = true;
        message = 'Could not connect to SerpAPI. Showing sample radar results.';
        jobs = getDemoJobs(searchQuery, searchLocation);
      }
    }

    // Classify experience levels & employment type deterministically for all fetched jobs
    jobs = jobs.map(j => ({
      ...j,
      ...classifyJob(j),
    }));

    // Prioritize jobs matching user's active filters so Gemini fit scoring focuses on relevant roles first
    if (activeExpFilters.length > 0 || activeEmpFilters.length > 0) {
      const matching: any[] = [];
      const nonMatching: any[] = [];
      for (const j of jobs) {
        if (matchesJobFilters(j, activeExpFilters, activeEmpFilters)) {
          matching.push(j);
        } else {
          nonMatching.push(j);
        }
      }
      jobs = [...matching, ...nonMatching];
    }

    // If resumeText is provided and GEMINI_API_KEY is configured, compute fit match scores
    const geminiKey = process.env.GEMINI_API_KEY;
    if (resumeText && geminiKey && geminiKey !== 'your-gemini-api-key-here' && jobs.length > 0) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        
        // Take up to 10 jobs for AI scoring to rank the entire primary radar view
        const topJobs = jobs.slice(0, 10);
        const jobSnippets = topJobs.map((j, i) => 
          `[Job ${i}] Title: "${j.title}", Company: "${j.company}", Description: "${(j.description || '').slice(0, 1200)}"`
        ).join('\n\n');

        const prompt = `
You are an expert career transition and talent recruitment advisor.
Evaluate the candidate's Master Resume against the following job opportunities.
Candidate Resume Snippet:
"""
${resumeText.slice(0, 3500)}
"""

Target Jobs:
${jobSnippets}

For each job, evaluate:
1. index: integer matching the [Job index] number (0 to ${topJobs.length - 1})
2. matchScore: integer between 42 and 96 (realistic percentage of alignment based on transferable skills, seniority, and domain relevance)
3. matchRationale: 1 concise sentence explaining why this candidate is a fit or what transferable skills match.
4. topMatches: array of 2-3 key transferable skills / qualifications found in both.
5. keyPoints: array of 3-4 crisp bullet points (max 15 words each) summarizing the role's main responsibilities and key requirements so the user can scan quickly without reading a wall of text.

Respond strictly in valid JSON format matching this array:
[
  {
    "index": 0,
    "matchScore": 88,
    "matchRationale": "Strong alignment in stakeholder management, team leadership, and domain operations.",
    "topMatches": ["Leadership", "Stakeholder Engagement", "Operational Strategy"],
    "keyPoints": [
      "Lead Core Payments and Lending product roadmap across Southeast Asia",
      "Align cross-functional engineering, design, and compliance teams",
      "Requires 5+ years of agile software product management experience"
    ]
  }
]
`;

        const geminiRes = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            // Opt out of AI Studio request logging for this sensitive CV content.
            store: false,
            thinkingConfig: { thinkingBudget: 0 },
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        });

        if (geminiRes.text) {
          let cleaned = geminiRes.text.trim();
          if (cleaned.startsWith('```json')) {
            cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
          } else if (cleaned.startsWith('```')) {
            cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
          }
          const matchData: Array<{ index: number; matchScore: number; matchRationale: string; topMatches: string[]; keyPoints?: string[] }> = JSON.parse(cleaned);
          const matchMap = new Map(matchData.map(m => [Number(m.index), m]));

          jobs = jobs.map((j, idx) => {
            const match = matchMap.get(idx);
            if (match && typeof match.matchScore === 'number') {
              const validKeyPoints = Array.isArray(match.keyPoints)
                ? match.keyPoints.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, 4)
                : [];
              return {
                ...j,
                matchScore: match.matchScore,
                matchRationale: match.matchRationale,
                topMatches: match.topMatches || ['Core Competency'],
                keyPoints: validKeyPoints.length > 0 ? validKeyPoints : extractJobKeyPoints(j.description, 4)
              };
            }
            // Baseline for extra jobs beyond scored batch
            return {
              ...j,
              matchScore: Math.max(50, 70 - idx * 2),
              matchRationale: 'Opportunity matching broader industry keywords.',
              topMatches: ['Domain Skills'],
              keyPoints: extractJobKeyPoints(j.description, 4)
            };
          });
        }
      } catch (geminiErr) {
        console.warn('Gemini match scoring failed or timed out:', geminiErr);
        // Fallback to dynamic keyword relevance matching
        jobs = jobs.map((j, idx) => ({
          ...j,
          matchScore: computeRelevanceScore(j, searchQuery, idx),
          matchRationale: `Potentially matching opportunity for ${searchQuery}.`
        }));
      }
    } else {
      // Dynamic query relevance scores if resume is not analyzed yet
      jobs = jobs.map((j, idx) => ({
        ...j,
        matchScore: j.matchScore || computeRelevanceScore(j, searchQuery, idx),
        matchRationale: j.matchRationale || `Search relevance for "${searchQuery}". Upload Master CV for personalized AI fit scoring.`
      }));
    }

    // Final safeguard: filter out any blocked or scam jobs and ensure concise keyPoints exist
    jobs = jobs
      .filter(j => !isBlockedJob(j))
      .map(j => ({
        ...j,
        keyPoints: Array.isArray(j.keyPoints) && j.keyPoints.length > 0
          ? j.keyPoints
          : extractJobKeyPoints(j.description || '', 4)
      }));

    // Sort jobs strictly from highest match score to lowest match score (highest on top)
    jobs.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

    return NextResponse.json({
      jobs,
      isDemo,
      hasApiKey,
      message,
      query: searchQuery,
      location: searchLocation,
      totalCount: jobs.length,
      // Portals actively queried in this request (only when live API is used)
      portalsSurveyed: isDemo ? [] : PORTAL_TARGETS.map(p => p.label)
    });

  } catch (error: any) {
    console.error('Radar route error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Dynamic keyword relevance calculation when resume is not provided or Gemini is unavailable
function computeRelevanceScore(job: any, query: string, index: number) {
  const qWords = (query || '').toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const titleLower = (job.title || '').toLowerCase();
  const descLower = (job.description || '').slice(0, 500).toLowerCase();

  let matches = 0;
  for (const w of qWords) {
    if (titleLower.includes(w)) matches += 2;
    else if (descLower.includes(w)) matches += 1;
  }

  // Realistic scored distribution from ~88% down to ~62%
  const baseScore = Math.min(91, Math.max(58, 68 + matches * 6 - index * 2));
  return baseScore;
}

// Curated realistic demo jobs for testing without an active API key
function getDemoJobs(query: string, location: string) {
  const loc = location || 'Singapore';
  return [
    {
      id: 'demo-1',
      title: query ? `Senior ${query}` : 'Senior Product Manager - Enterprise SaaS',
      company: 'Grab Financial Group',
      location: loc,
      via: 'via LinkedIn',
      description: 'We are seeking an experienced Product Manager to lead our Core Payments and Lending initiative. In this role, you will define product vision, align cross-functional engineering and compliance teams, and drive go-to-market execution across Southeast Asia. Requirements: 5+ years of software product management experience, track record in agile environments, strong analytical mindset, and proven ability to bridge business objectives with engineering execution.',
      postedAt: '2 days ago',
      scheduleType: 'Full-time',
      salary: '$8,500 - $13,000 / month',
      applyLink: 'https://www.linkedin.com/jobs',
      thumbnail: 'https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=100&h=100&fit=crop',
      matchScore: 88,
      matchRationale: 'Exceptional match with your background in agile delivery, stakeholder alignment, and product execution.',
      topMatches: ['Product Strategy', 'Agile Roadmapping', 'Cross-functional Leadership']
    },
    {
      id: 'demo-2',
      title: query ? `Lead ${query}` : 'Lead Technical Operations Director',
      company: 'Shopee (Sea Ltd)',
      location: loc,
      via: 'via Indeed',
      description: 'Lead operational excellence across regional marketplace platforms. You will oversee operational metrics, incident resolution workflows, and partner with regional country directors to scale efficiency. Requirements: 8+ years leading technology or operations programs, expertise in SLA governance, root-cause process re-engineering, and managing high-performing operational teams.',
      postedAt: '1 day ago',
      scheduleType: 'Full-time',
      salary: '$10,000 - $16,000 / month',
      applyLink: 'https://careers.shopee.sg',
      thumbnail: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&h=100&fit=crop',
      matchScore: 82,
      matchRationale: 'Strong alignment with your operational scaling experience and team leadership capabilities.',
      topMatches: ['Process Re-engineering', 'SLA Governance', 'Regional Operations']
    },
    {
      id: 'demo-3',
      title: query ? `${query} (Growth & Platform)` : 'Product & Strategy Manager (Fintech)',
      company: 'Stripe',
      location: `${loc} (Hybrid / Flexible)`,
      via: 'via Greenhouse',
      description: 'Stripe is building the economic infrastructure for the internet. As a Product & Strategy Manager in our APAC hub, you will identify high-growth market opportunities, launch local payment methods, and collaborate closely with global engineering leaders. Requirements: Experience scaling tech products, exceptional written communication, structured problem-solving, and customer obsession.',
      postedAt: '3 days ago',
      scheduleType: 'Full-time',
      salary: 'Competitive Equity + Bonus',
      applyLink: 'https://stripe.com/jobs',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100&h=100&fit=crop',
      matchScore: 79,
      matchRationale: 'Your structured communication and strategic expansion skills map directly to Stripe’s culture.',
      topMatches: ['Market Expansion', 'Strategic Planning', 'Executive Communication']
    },
    {
      id: 'demo-4',
      title: query ? `Director of ${query}` : 'Associate Director - Digital Transformation',
      company: 'Standard Chartered Bank',
      location: loc,
      via: 'via LinkedIn',
      description: 'Drive the next chapter of digital banking innovation. Lead legacy workflow modernization, champion modern customer journeys, and coordinate between compliance, risk, and delivery teams. Requirements: Extensive experience in digital transformation, change management, and operating within regulated institutional frameworks.',
      postedAt: '4 days ago',
      scheduleType: 'Full-time',
      salary: '$12,000 - $18,000 / month',
      applyLink: 'https://www.sc.com/en/careers',
      thumbnail: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=100&h=100&fit=crop',
      matchScore: 74,
      matchRationale: 'Solid transferable background in organizational change and governance.',
      topMatches: ['Digital Transformation', 'Risk & Compliance', 'Change Management']
    },
    {
      id: 'demo-5',
      title: query ? `VP / Head of ${query}` : 'Vice President, Product & AI Strategy',
      company: 'DBS Bank',
      location: loc,
      via: 'via LinkedIn',
      description: 'Executive leadership role shaping enterprise AI product strategy across consumer and institutional banking. Partner with C-suite stakeholders, manage multi-disciplinary product directors, and oversee P&L impact. Requirements: 12+ years of product leadership experience and executive stakeholder management.',
      postedAt: '2 days ago',
      scheduleType: 'Full-time',
      salary: '$18,000 - $26,000 / month',
      applyLink: 'https://www.dbs.com/careers',
      thumbnail: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=100&h=100&fit=crop',
      matchScore: 76,
      matchRationale: 'Strong strategic leadership alignment with your cross-functional transformation background.',
      topMatches: ['Executive Strategy', 'P&L Ownership', 'Enterprise AI']
    },
    {
      id: 'demo-6',
      title: query ? `Associate ${query}` : 'Associate Product Manager (Entry-level)',
      company: 'Carousell Group',
      location: loc,
      via: 'via MyCareersFuture',
      description: 'Join our marketplace product team as an Associate Product Manager. Work alongside senior PMs and engineers to ship user-facing experiments, run A/B tests, and analyze funnel conversion metrics. Requirements: 1-2 years of product or analytical experience, strong structured problem-solving.',
      postedAt: '5 days ago',
      scheduleType: 'Full-time',
      salary: '$5,000 - $7,200 / month',
      applyLink: 'https://careers.carousell.com',
      thumbnail: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=100&h=100&fit=crop',
      matchScore: 68,
      matchRationale: 'Foundational product execution role matching your analytical and user-research experience.',
      topMatches: ['A/B Testing', 'Product Analytics', 'User Research']
    }
  ];
}
