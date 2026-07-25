// path: lib/social/scheduler.ts

export interface SocialJob {
  id: string;
  platform: 'instagram' | 'youtube' | 'linkedin';
  contentPayload: Record<string, unknown>;
  runAt: Date;
  createdAt: Date;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
}

// In-memory job storage for now
// In production, use a database like PostgreSQL + Bull/BullMQ for queue
const jobs: Map<string, SocialJob> = new Map();

export function scheduleJob(job: Omit<SocialJob, 'id' | 'createdAt' | 'status'>): string {
  const id = `job_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const fullJob: SocialJob = {
    ...job,
    id,
    createdAt: new Date(),
    status: 'pending',
  };

  jobs.set(id, fullJob);
  console.log(`📅 Job scheduled:`, { id, platform: job.platform, runAt: job.runAt });
  return id;
}

export function getPendingJobs(): SocialJob[] {
  const now = new Date();
  return Array.from(jobs.values()).filter(
    (job) => job.status === 'pending' && job.runAt <= now
  );
}

export function updateJobStatus(
  jobId: string,
  status: SocialJob['status'],
  error?: string
): void {
  const job = jobs.get(jobId);
  if (job) {
    job.status = status;
    if (error) {
      job.error = error;
    }
    console.log(`📅 Job updated:`, { jobId, status, error });
  }
}

export function getJobStatus(jobId: string): SocialJob | null {
  return jobs.get(jobId) || null;
}
