import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// ─── GET /api/community/peers ────────────────────────────────────────────────
// Finds users with similar skills or same role/location
router.get('/peers', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  const userProfile = await prisma.jobSeekerProfile.findUnique({
    where: { userId },
  });

  if (!userProfile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const userSkills = JSON.parse(userProfile.skills || '[]') as string[];

  // Get list of users the current user has blocked or is blocked by
  const blockedUsers = await prisma.block.findMany({
    where: {
      OR: [
        { blockerId: userId },
        { blockedId: userId }
      ]
    },
    select: { blockerId: true, blockedId: true }
  });
  const blockedUserIds = blockedUsers.map(b => b.blockerId === userId ? b.blockedId : b.blockerId);

  // Find other candidates
  const peers = await prisma.jobSeekerProfile.findMany({
    where: {
      userId: {
        not: userId,
        notIn: blockedUserIds
      },
      OR: [
        { location: userProfile.location },
      ],
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
        }
      }
    },
    take: 20,
  });

  const matchedPeers = peers.map((p: any) => {
    const pSkills = JSON.parse(p.skills || '[]') as string[];
    const commonSkills = userSkills.filter(s => pSkills.includes(s));
    return {
      userId: p.userId,
      fullName: p.fullName,
      location: p.location,
      skills: pSkills,
      commonSkills,
      photoUrl: p.photoUrl,
    };
  }).sort((a: any, b: any) => b.commonSkills.length - a.commonSkills.length);

  res.json(matchedPeers);
});

// ─── GET /api/community/conversations ─────────────────────────────────────────
router.get('/conversations', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  // Get list of users the current user has blocked or is blocked by
  const blockedUsers = await prisma.block.findMany({
    where: {
      OR: [
        { blockerId: userId },
        { blockedId: userId }
      ]
    },
    select: { blockerId: true, blockedId: true }
  });
  const blockedUserIds = blockedUsers.map((b: { blockerId: string, blockedId: string }) => b.blockerId === userId ? b.blockedId : b.blockerId);

  const conversations = await prisma.conversation.findMany({
    where: {
      participants: {
        some: { userId }
      },
      // Exclude conversations where any participant is blocked
      NOT: {
        participants: {
          some: {
            userId: { in: blockedUserIds }
          }
        }
      }
    },
    include: {
      participants: {
        include: {
          user: {
            include: {
              jobSeekerProfile: {
                select: { fullName: true, photoUrl: true }
              }
            }
          }
        }
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      }
    },
    orderBy: { updatedAt: 'desc' }
  });

  res.json(conversations);
});

// ─── GET /api/community/conversations/:id/messages ───────────────────────────
router.get('/conversations/:id/messages', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const conversationId = req.params.id;

  // Check if user is part of the conversation
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId }
    }
  });

  if (!participant) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    include: {
      sender: {
        select: { id: true, email: true }
      }
    }
  });

  res.json(messages);
});

// ─── POST /api/community/conversations/start ─────────────────────────────────
// Start or get a conversation with another user
router.post('/conversations/start', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const { recipientId } = req.body;

  if (!recipientId) {
    res.status(400).json({ error: 'Recipient ID is required' });
    return;
  }

  // Check if conversation already exists
  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId } } },
        { participants: { some: { userId: recipientId } } }
      ]
    }
  });

  if (existing) {
    res.json(existing);
    return;
  }

  // Create new conversation
  const conversation = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId },
          { userId: recipientId }
        ]
      }
    }
  });

  res.status(201).json(conversation);
});

// ─── POST /api/community/block ───────────────────────────────────────────────
router.post('/block', requireAuth, async (req: Request, res: Response) => {
  const blockerId = req.user!.userId;
  const { blockedId } = req.body;

  if (!blockedId) {
    res.status(400).json({ error: 'Blocked user ID is required' });
    return;
  }

  try {
    await prisma.block.create({
      data: { blockerId, blockedId }
    });
    res.json({ message: 'User blocked successfully' });
  } catch (err) {
    res.status(400).json({ error: 'User is already blocked or does not exist' });
  }
});

// ─── POST /api/community/unblock ─────────────────────────────────────────────
router.post('/unblock', requireAuth, async (req: Request, res: Response) => {
  const blockerId = req.user!.userId;
  const { blockedId } = req.body;

  if (!blockedId) {
    res.status(400).json({ error: 'User ID to unblock is required' });
    return;
  }

  await prisma.block.deleteMany({
    where: { blockerId, blockedId }
  });

  res.json({ message: 'User unblocked successfully' });
});

export default router;
