import type { ExperienceLevel, EmploymentType } from '@/lib/job-filters';

export const SAVED_JOBS_STORAGE_KEY = 'ascent_saved_jobs';
export const SAVED_JOBS_UPDATED_EVENT = 'ascent-saved-jobs-updated';

export interface SavedJob {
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
  savedAt: string;
}

export type SaveableJobInput = Omit<SavedJob, 'savedAt'>;

/**
 * Generates a stable, normalized key for matching a job across searches,
 * since SerpAPI job IDs can vary between requests.
 */
export function getSavedJobKey(job: { title?: string; company?: string }): string {
  const title = (job.title || '').trim().toLowerCase();
  const company = (job.company || '').trim().toLowerCase();
  return `${title}::${company}`;
}

export function readSavedJobs(): SavedJob[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedJob => Boolean(item && item.title && item.description))
      .sort((a, b) => new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime());
  } catch {
    return [];
  }
}

export function writeSavedJobs(jobs: SavedJob[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(jobs));
    window.dispatchEvent(new Event(SAVED_JOBS_UPDATED_EVENT));
  } catch (err) {
    console.error('Failed to persist saved jobs:', err);
  }
}

export function isJobBookmarked(
  savedJobs: SavedJob[],
  candidate: { title?: string; company?: string }
): boolean {
  const key = getSavedJobKey(candidate);
  return savedJobs.some((item) => getSavedJobKey(item) === key);
}

export function toggleSavedJob(candidate: SaveableJobInput): {
  jobs: SavedJob[];
  isSaved: boolean;
} {
  const existing = readSavedJobs();
  const key = getSavedJobKey(candidate);
  const index = existing.findIndex((item) => getSavedJobKey(item) === key);

  if (index >= 0) {
    const next = existing.filter((_, idx) => idx !== index);
    writeSavedJobs(next);
    return { jobs: next, isSaved: false };
  }

  const newEntry: SavedJob = {
    ...candidate,
    id: key,
    savedAt: new Date().toISOString(),
  };
  const next = [newEntry, ...existing];
  writeSavedJobs(next);
  return { jobs: next, isSaved: true };
}

export function removeSavedJob(jobOrKey: string | { title?: string; company?: string }): SavedJob[] {
  const existing = readSavedJobs();
  const targetKey = typeof jobOrKey === 'string' ? jobOrKey : getSavedJobKey(jobOrKey);
  const next = existing.filter((item) => getSavedJobKey(item) !== targetKey && item.id !== targetKey);
  writeSavedJobs(next);
  return next;
}
