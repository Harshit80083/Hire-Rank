import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// GET /api/applications/me - Get applications for logged in job seeker
router.get(
  '/me',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;
      
      const profile = await prisma.jobSeekerProfile.findUnique({
        where: { userId }
      });

      if (!profile) {
        res.json([]);
        return;
      }

      const applications = await prisma.application.findMany({
        where: { seekerId: profile.id },
        include: {
          job: {
            include: { company: true }
          }
        },
        orderBy: { submittedAt: 'desc' }
      });
      res.json(applications);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch applications' });
    }
  }
);

// POST /api/applications - Apply to a job (requires job seeker role)
const submitApplicationSchema = z.object({
  jobId: z.string().uuid(),
  coverLetter: z.string().optional()
});

router.post(
  '/',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = submitApplicationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(422).json({ error: 'Validation failed', issues: parsed.error.issues });
        return;
      }

      const userId = req.user!.userId;
      const { jobId, coverLetter } = parsed.data;

      // Verify job exists
      const job = await prisma.jobListing.findUnique({ where: { id: jobId } });
      if (!job || job.status !== 'open') {
        res.status(404).json({ error: 'Job not found or closed' });
        return;
      }

      // Verify profile is set up
      const profile = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
      if (!profile || !profile.isComplete) {
        res.status(403).json({ error: 'Please complete your profile first' });
        return;
      }

      // Create application
      const application = await prisma.application.create({
        data: {
          jobId,
          seekerId: profile.id,
          coverLetter,
          profileSnapshot: JSON.stringify({
             skills: profile.skills,
             workHistory: profile.workHistory
          })
        }
      });
      
      res.status(201).json(application);
    } catch (error: any) {
      // Prisma P2002 error: unique constraint failure
      if (error?.code === 'P2002') {
        res.status(409).json({ error: 'You have already applied to this job' });
        return;
      }
      res.status(500).json({ error: 'Failed to submit application' });
    }
  }
);

export default router;
