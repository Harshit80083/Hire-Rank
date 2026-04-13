import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z, ZodIssue } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { PrismaClient } from '@prisma/client';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { sendVerificationEmail, sendPasswordResetEmail } from '../lib/email';
import { isValidPassword } from '../lib/password';

const router = Router();
const prisma = new PrismaClient();

// ─── Helpers ─────────────────────────────────────────────────────────────────

function zodFields(issues: ZodIssue[]): string[] {
  return issues.map((i) => i.path.join('.'));
}

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['job_seeker', 'employer']),
  companyName: z.string().optional(),
  companyAddress: z.string().optional(),
  industry: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
});

const completeResetSchema = z.object({
  email: z.string().email(),
  token: z.string().length(6), // 6-digit numeric OTP
  newPassword: z.string().min(1),
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

// ─── POST /api/auth/register ──────────────────────────────────────────────────

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { email, password, role } = parsed.data;

  // Requirement 1.7 — password policy
  if (!isValidPassword(password)) {
    res.status(422).json({
      error: 'Validation failed',
      fields: ['password'],
      message: 'Password must be at least 8 characters and contain at least one uppercase letter and one number',
    });
    return;
  }

  // Requirement 1.2 — duplicate email
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'Email is already registered' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const verificationToken = uuidv4();

  const user = await prisma.user.create({
    data: { 
        email, 
        passwordHash, 
        role,
        ...(role === 'employer' ? {
            companyProfile: {
                create: { 
                    companyName: parsed.data.companyName || "",
                    location: parsed.data.companyAddress || "",
                    industry: parsed.data.industry || ""
                }
            }
        } : {})
    },
  });

  // Queue verification email (Requirement 1.1)
  await sendVerificationEmail(email, verificationToken);

  res.status(201).json({
    message: 'Registration successful. Please check your email to verify your account.',
    userId: user.id,
  });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    // Requirement 1.4 — generic error (don't reveal which field is wrong)
    if (!user) {
      console.warn(`[AUTH] Login attempt failed: User not found (${email})`);
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      console.warn(`[AUTH] Login attempt failed: Password mismatch (${email})`);
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

  if (!user.isActive) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  // Requirement 1.3 — issue tokens
    res.json({ accessToken, refreshToken, role: user.role });
  } catch (err: any) {
    console.error(`[AUTH] Login system error:`, err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { refreshToken } = parsed.data;

  try {
    const payload = verifyRefreshToken(refreshToken);

    // Ensure user still exists and is active (Requirement 1.5)
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const newPayload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(newPayload);

    res.json({ accessToken });
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
});

// ─── POST /api/auth/reset-password ───────────────────────────────────────────

router.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { email } = parsed.data;

  // Requirement 1.6 — always respond with success to avoid email enumeration
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive) {
    // Generate a 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const resetExpiry = new Date(Date.now() + 600000); // 10 minutes from now (tighter for OTP)

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: otp,
        resetPasswordExpires: resetExpiry,
      },
    });

    // We'll reuse the same mock email function but pass the OTP
    await sendPasswordResetEmail(email, otp);
  }

  res.json({ message: 'If that email is registered, an OTP has been sent (check server console).' });
});

// ─── POST /api/auth/verify-otp ───────────────────────────────────────────────

router.post('/verify-otp', async (req: Request, res: Response): Promise<void> => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { email, otp } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      email,
      resetPasswordToken: otp,
      resetPasswordExpires: { gte: new Date() },
    },
  });

  if (!user) {
    res.status(400).json({ error: 'Invalid or expired OTP.' });
    return;
  }

  res.json({ message: 'OTP verified successfully.' });
});

// ─── POST /api/auth/complete-reset ───────────────────────────────────────────

router.post('/complete-reset', async (req: Request, res: Response): Promise<void> => {
  const parsed = completeResetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ error: 'Validation failed', fields: zodFields(parsed.error.issues) });
    return;
  }

  const { email, token, newPassword } = parsed.data;

  // Requirement 1.7 — password policy
  if (!isValidPassword(newPassword)) {
    res.status(422).json({
      error: 'Validation failed',
      fields: ['newPassword'],
      message: 'Password must be at least 8 characters and contain at least one uppercase letter and one number',
    });
    return;
  }

  const user = await prisma.user.findFirst({
    where: {
      email,
      resetPasswordToken: token,
      resetPasswordExpires: { gte: new Date() },
    },
  });

  if (!user) {
    res.status(400).json({ error: 'Password reset token is invalid or has expired.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    },
  });

  res.json({ message: 'Password has been successfully reset.' });
});

export default router;
