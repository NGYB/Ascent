/**
 * Deterministic classification and filtering for Smart Job Radar listings
 * across LinkedIn-style Experience Levels and Employment Types.
 */

export const EXPERIENCE_LEVELS = [
  'Entry-level',
  'Senior',
  'Manager',
  'Director',
  'Executive',
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export interface FilterableJob {
  title?: string;
  description?: string;
  scheduleType?: string;
  experienceLevels?: ExperienceLevel[];
  employmentType?: EmploymentType;
}

const INTERN_TITLE_PATTERN =
  /\b(intern|internship|co-?op|industrial attachment|summer analyst|working student)\b/i;

const CONTRACT_SCHEDULE_PATTERN =
  /\b(contract|contractor|temp|temporary|freelance|contingent)\b/i;

// Matches contract roles without false-positiving on permanent "Contract Manager" titles.
const CONTRACT_TITLE_PATTERN =
  /(?:\((?:[^)]*\b(?:contract|contractor|fixed[- ]term|temp|temporary|ftc|\d+\s*(?:mos?|months?|yrs?|years?))\b[^)]*)\)|\b(?:contractor|freelance|fixed[- ]term|contingent worker|temp[- ]to[- ]hire|contract role|contract position|contract basis|\d+[- ]months? contract)\b|[-–—|/]\s*(?:contract|contractor|temp)\b|\bcontract\s*[-–—|/]\s*)/i;

const CONTRACT_DESC_PATTERN =
  /\b(?:employment type\s*:\s*(?:contract|contractor|temporary|fixed[- ]term)|this is a (?:\d+[- ]month )?(?:contract|fixed[- ]term|temporary) (?:role|position|engagement)|initial \d+[- ]month contract|contract duration)\b/i;

const PART_TIME_PATTERN = /\bpart[- ]time\b/i;

// Executive leadership (carefully avoids APAC "Sales/Account/Marketing/Admin Executive" titles)
const EXECUTIVE_TITLE_PATTERN =
  /\b(chief\s+[a-z\s]+officer|ceo|cto|cpo|coo|cfo|cio|ciso|cmo|cro|cdo|cao|svp|evp|vp|v\.p\.|vice president|managing director|executive director|general manager|head of|c-suite)\b/i;

const DIRECTOR_TITLE_PATTERN =
  /\b(senior director|associate director|group director|managing director|executive director|assistant director|deputy director|director|head of)\b/i;

const ASSOCIATE_DIRECTOR_PATTERN = /\bassociate director\b/i;

// Manager titles (carefully handled with Associate/Assistant/Entry overrides)
const MANAGER_TITLE_PATTERN =
  /\b(manager|mgr|engineering manager|product manager|program manager|programme manager|project manager|product owner|scrum master|team lead|product lead|chapter lead)\b/i;

const ENTRY_TITLE_PATTERN =
  /\b(entry[- ]level|junior|jr\.?|associate|graduate|grad|fresh grad|trainee|apprentice|coordinator|assistant)\b/i;

// APAC/UK IC titles using "Executive" without being senior leadership
const APAC_IC_EXECUTIVE_PATTERN =
  /\b(account|sales|marketing|operations|ops|business development|hr|human resources|admin|administrative|finance|customer|client|recruitment|pr)\s+executive\b/i;

const SENIOR_TITLE_PATTERN =
  /\b(senior|sr\.?|staff|principal|lead|architect|specialist|fellow|distinguished|iii|iv|l[5-9])\b/i;

/**
 * Classifies a job's primary Employment Type.
 * Priority: Internship > Contract > Part-time > Full-time.
 * Ensures intern or contract roles are excluded when filtering strictly for "Full-time".
 */
export function classifyEmploymentType(job: FilterableJob): EmploymentType {
  const title = job.title || '';
  const schedule = job.scheduleType || '';
  const descHead = (job.description || '').slice(0, 800);

  if (INTERN_TITLE_PATTERN.test(title) || /\bintern/i.test(schedule)) {
    return 'Internship';
  }

  if (
    CONTRACT_SCHEDULE_PATTERN.test(schedule) ||
    CONTRACT_TITLE_PATTERN.test(title) ||
    CONTRACT_DESC_PATTERN.test(descHead)
  ) {
    return 'Contract';
  }

  if (PART_TIME_PATTERN.test(schedule) || PART_TIME_PATTERN.test(title)) {
    return 'Part-time';
  }

  return 'Full-time';
}

/**
 * Classifies a job into matching LinkedIn-style Experience Levels.
 * Internships return [] so selecting any full-career tier excludes intern roles.
 */
export function classifyExperienceLevels(job: FilterableJob): ExperienceLevel[] {
  const title = job.title || '';
  const descHead = (job.description || '').slice(0, 1500);
  const employmentType = job.employmentType || classifyEmploymentType(job);

  if (employmentType === 'Internship') {
    return [];
  }

  const levels = new Set<ExperienceLevel>();

  // 1. Executive & Director
  if (EXECUTIVE_TITLE_PATTERN.test(title)) {
    levels.add('Executive');
  }

  if (DIRECTOR_TITLE_PATTERN.test(title)) {
    levels.add('Director');
  }

  // 2. Entry-level (handle "Associate Director" and "Associate VP" safely)
  const isAssociateDirector = ASSOCIATE_DIRECTOR_PATTERN.test(title);
  const isEntryKeyword =
    ENTRY_TITLE_PATTERN.test(title) &&
    !isAssociateDirector &&
    !/\bassistant\s+(?:director|vice president|vp|general manager)\b/i.test(title);

  const isApacIcExec =
    APAC_IC_EXECUTIVE_PATTERN.test(title) && !SENIOR_TITLE_PATTERN.test(title);

  if (isEntryKeyword || isApacIcExec) {
    levels.add('Entry-level');
  }

  // 3. Senior
  if (SENIOR_TITLE_PATTERN.test(title)) {
    levels.add('Senior');
  }

  // 4. Manager (exclude purely Associate/Junior/Assistant IC titles unless also Senior/Manager-lead)
  if (
    MANAGER_TITLE_PATTERN.test(title) &&
    !isEntryKeyword &&
    !levels.has('Director') &&
    !levels.has('Executive')
  ) {
    levels.add('Manager');
  }

  // 5. Fallback from description years-of-experience when title gives no explicit signal
  if (levels.size === 0 && descHead) {
    if (/\b(?:5|6|7|8|9|10|12)\+?\s*years?\b/i.test(descHead)) {
      levels.add('Senior');
    } else if (
      /\b(?:0[-–—to\s]+2|0[-–—to\s]+3|1[-–—to\s]+2)\s*years?\b|\b(?:fresh graduate|entry[- ]level|no prior experience)\b/i.test(
        descHead
      )
    ) {
      levels.add('Entry-level');
    }
  }

  return Array.from(levels);
}

/**
 * Computes both experienceLevels and employmentType for a job.
 */
export function classifyJob(job: FilterableJob): {
  experienceLevels: ExperienceLevel[];
  employmentType: EmploymentType;
} {
  const employmentType = classifyEmploymentType(job);
  const experienceLevels = classifyExperienceLevels({ ...job, employmentType });
  return { experienceLevels, employmentType };
}

/**
 * Returns true if a job satisfies the user's selected Experience Level and Employment Type filters.
 * Empty selection in a filter group means "All" for that dimension.
 */
export function matchesJobFilters(
  job: FilterableJob,
  selectedExperienceLevels: ExperienceLevel[],
  selectedEmploymentTypes: EmploymentType[]
): boolean {
  const classified =
    job.experienceLevels !== undefined && job.employmentType !== undefined
      ? {
          experienceLevels: job.experienceLevels,
          employmentType: job.employmentType,
        }
      : classifyJob(job);

  if (selectedEmploymentTypes.length > 0) {
    if (!selectedEmploymentTypes.includes(classified.employmentType)) {
      return false;
    }
  }

  if (selectedExperienceLevels.length > 0) {
    const hasMatch = classified.experienceLevels.some((lvl) =>
      selectedExperienceLevels.includes(lvl)
    );
    if (!hasMatch) {
      return false;
    }
  }

  return true;
}
