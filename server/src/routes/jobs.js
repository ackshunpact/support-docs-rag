import { Router } from 'express';
import { getJobs, getJobById } from '../lib/ingest.js';

const router = Router();

// GET /api/jobs — list view metadata only (no full markdown body).
router.get('/', (req, res) => {
  const jobs = getJobs().map((job) => ({
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    employmentType: job.employmentType,
    postedDate: job.postedDate,
    tags: job.tags,
  }));
  res.json({ jobs });
});

// GET /api/jobs/:id — full metadata + raw markdown for the detail view.
router.get('/:id', (req, res) => {
  const job = getJobById(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json({ job });
});

export default router;
