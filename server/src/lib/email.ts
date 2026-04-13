import nodemailer from 'nodemailer';

const isDev = process.env.NODE_ENV !== 'production';

// Create a transporter using SMTP settings from .env
const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  // Only use real SMTP if all credentials are provided
  if (host && user && pass && user !== 'your-smtp-user') {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for 465, false for other ports
      auth: { user, pass },
    });
  }
  return null;
};

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${token}`;
  const transporter = createTransporter();

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || '"HireRank" <noreply@hyrank.ai>',
        to,
        subject: "Verify your email - HireRank",
        html: `
          <h1>Welcome to HireRank!</h1>
          <p>Please click the link below to verify your account:</p>
          <a href="${link}">${link}</a>
        `,
      });
      return;
    } catch (error) {
      console.error('[Email Error] Failed to send verification email:', error);
    }
  }

  // Fallback to console in dev or if SMTP fails
  if (isDev) {
    console.log('------------------------------------------------------');
    console.log(`[Email Mock] Verification for ${to}: ${link}`);
    console.log('------------------------------------------------------');
  }
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const transporter = createTransporter();

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || '"HireRank" <noreply@hyrank.ai>',
        to,
        subject: "Your Password Reset OTP - HireRank",
        html: `
          <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 500px;">
            <h2 style="color: #F97316;">HireRank Security</h2>
            <p>You requested a password reset. Use the One-Time Password (OTP) below to continue:</p>
            <div style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #F97316; margin: 20px 0;">${token}</div>
            <p style="color: #666; font-size: 14px;">This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
          </div>
        `,
      });
      return;
    } catch (error) {
      console.error('[Email Error] Failed to send password reset email:', error);
    }
  }

  // Fallback to console
  if (isDev) {
    console.log('------------------------------------------------------');
    console.log(`[Email Mock] Password reset OTP for ${to}: ${token}`);
    console.log('------------------------------------------------------');
  }
}
