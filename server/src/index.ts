import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import { verifyAccessToken } from './lib/jwt';
import authRouter from './routes/auth';
import profileRouter from './routes/profile';
import jobsRouter from './routes/jobs';
import applicationsRouter from './routes/applications';
import communityRouter from './routes/community';
const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

// Serve uploaded files (resumes, etc.)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Serve frontend static files
app.use(express.static(path.join(process.cwd(), '../client/dist')));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/community', communityRouter);

// ─── Socket.io Messaging Logic ────────────────────────────────────────────────
io.on('connection', (socket) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    socket.disconnect();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const userId = payload.userId;

    socket.on('join_conversation', (conversationId: string) => {
      socket.join(conversationId);
      console.log(`User ${userId} joined room ${conversationId}`);
    });

    socket.on('send_message', async (data: { conversationId: string; content: string }) => {
      const { conversationId, content } = data;

      // 1. Get conversation participants to find recipient
      const participants = await prisma.conversationParticipant.findMany({
        where: { conversationId }
      });
      
      const participant = participants.find(p => p.userId === userId);
      if (!participant) return;

      const recipient = participants.find(p => p.userId !== userId);
      if (recipient) {
        // 2. Check for blocks
        const block = await prisma.block.findFirst({
          where: {
            OR: [
              { blockerId: userId, blockedId: recipient.userId },
              { blockerId: recipient.userId, blockedId: userId }
            ]
          }
        });

        if (block) {
          console.log(`Message blocked between ${userId} and ${recipient.userId}`);
          return;
        }
      }

      const message = await prisma.message.create({
        data: {
          conversationId,
          content,
          senderId: userId,
        },
        include: {
          sender: {
            select: { id: true, email: true }
          }
        }
      });

      // Update conversation updatedAt
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() }
      });

      // Broadcast to everybody in the room
      io.to(conversationId).emit('new_message', message);
    });

    socket.on('disconnect', () => {
      console.log(`User ${userId} disconnected`);
    });
  } catch (error) {
    socket.disconnect();
  }
});

// Catch-all route to serve the frontend for any non-API routes
// (When the frontend is hosted separately, e.g. on Vercel, there is no client/dist here.)
const clientIndex = path.join(process.cwd(), '../client/dist/index.html');
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads') && fs.existsSync(clientIndex)) {
    res.sendFile(clientIndex);
  } else if (req.path === '/') {
    res.json({ status: 'ok', service: 'HireRank API' });
  } else {
    res.status(404).json({ error: 'Not found' });
  }
});
if (require.main === module) {
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
