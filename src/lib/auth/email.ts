import nodemailer from "nodemailer";

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  reason?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendPasswordResetEmail(
  toEmail: string,
  resetUrl: string
): Promise<EmailSendResult> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      configured: false,
      reason:
        "SMTP email delivery is not configured (SMTP_HOST, SMTP_USER, SMTP_PASS). Contact your administrator or configure SMTP in .env.local.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject: "Reset Your Password — AI English Speaking Practice Assistant",
    text: `You requested a password reset. Open the following link within 1 hour to set a new password:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<p>You requested a password reset for your <strong>AI English Speaking Practice Assistant</strong> account.</p>
<p><a href="${resetUrl}">Click here to reset your password</a> (valid for 1 hour).</p>
<p>If you did not request this, you can safely ignore this email.</p>`,
  });

  return { sent: true, configured: true };
}
