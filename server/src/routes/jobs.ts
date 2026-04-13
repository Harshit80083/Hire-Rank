import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// GET /api/jobs - List open jobs with favorite status
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId; // Optionally get user if authenticated (but not required for listing)

    const jobs = await prisma.jobListing.findMany({
      where: { status: 'open' },
      include: {
        company: true,
        savedJobs: userId ? { where: { seeker: { userId } } } : false,
      },
      orderBy: { postedAt: 'desc' }
    });

    const jobsWithFav = jobs.map(job => ({
      ...job,
      isFavorite: (job as any).savedJobs?.length > 0
    }));

    res.json(jobsWithFav);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// GET /api/jobs/my-listings - Get jobs posted by the current recruiter
router.get(
  '/my-listings',
  requireAuth,
  requireRole('employer'),
  async (req: Request, res: Response) => {
    try {
      const userId = req.user!.userId;
      const company = await prisma.companyProfile.findUnique({ where: { userId } });
      
      if (!company) {
        return res.json([]);
      }

      const jobs = await prisma.jobListing.findMany({
        where: { companyId: company.id },
        include: { _count: { select: { applications: true } } },
        orderBy: { postedAt: 'desc' }
      });

      res.json(jobs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch listings' });
    }
  }
);

// GET /api/jobs/:id - Get specific job details
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const job = await prisma.jobListing.findUnique({
      where: { id: req.params.id },
      include: { company: true }
    });
    
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// POST /api/jobs - Create a new job listing (employer only)
const createJobSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(10),
  requirements: z.string().optional(),
  jobType: z.enum(['full-time', 'part-time', 'remote', 'contract']),
  location: z.string().min(2),
  salaryMin: z.number().optional(),
  salaryMax: z.number().optional(),
  industry: z.string().optional(),
  tenure: z.string().optional(),
  startDate: z.string().optional(),
  deadline: z.string().optional(),
  experienceLevel: z.string().optional()
});

router.post(
  '/',
  requireAuth,
  requireRole('employer'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = createJobSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(422).json({ error: 'Validation failed', issues: parsed.error.issues });
        return;
      }

      const userId = req.user!.userId;
      
      // Get the employer's company profile to link the job
      const company = await prisma.companyProfile.findUnique({
        where: { userId }
      });

      if (!company) {
        res.status(403).json({ error: 'Company profile not set up yet' });
        return;
      }

      const newJob = await prisma.jobListing.create({
        data: {
          ...parsed.data,
          deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : undefined,
          companyId: company.id
        }
      });

      res.status(201).json(newJob);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create job' });
    }
  }
);

// POST /api/jobs/:id/favorite - Save/Favorite a job (jobseeker only)
router.post(
  '/:id/favorite',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const jobId = req.params.id;
      const userId = req.user!.userId;

      const seeker = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
      if (!seeker) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      await prisma.savedJob.upsert({
        where: { seekerId_jobId: { seekerId: seeker.id, jobId } },
        create: { seekerId: seeker.id, jobId },
        update: {} // No-op if already saved
      });

      res.status(200).json({ message: 'Job favorited' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to favorite job' });
    }
  }
);

// DELETE /api/jobs/:id/favorite - Remove from favorites
router.delete(
  '/:id/favorite',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const jobId = req.params.id;
      const userId = req.user!.userId;

      const seeker = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
      if (!seeker) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      await prisma.savedJob.delete({
        where: { seekerId_jobId: { seekerId: seeker.id, jobId } }
      });

      res.status(200).json({ message: 'Job removed from favorites' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to remove from favorites' });
    }
  }
);

export default router;
