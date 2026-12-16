import fs from 'fs';
import nodemailer from 'nodemailer';

export interface EmailDispatchResult {
  sent: boolean;
  smtpConfigured: boolean;
  error?: string;
}

export async function sendPasswordResetCodeEmail(params: {
  toEmail: string;
  fullName: string;
  resetCode: string;
  roleLabel: string;
}): Promise<EmailDispatchResult> {
  const smtpHost = process.env.SMTP_HOST?.trim() || '';
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const smtpPass = process.env.SMTP_PASS?.trim() || '';
  const smtpPort = Number(process.env.SMTP_PORT) || 465;
  const smtpSecureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const smtpSecure =
    smtpSecureEnv === 'true'
      ? true
      : smtpSecureEnv === 'false'
        ? false
        : smtpPort === 465;
  const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser || 'no-reply@datacraft.academy';

  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);

  const subject = 'Data Analyst Portal — Password Reset Verification Code';
  const textBody = [
    `Hello ${params.fullName || 'Portal Administrator'},`,
    '',
    `A password reset was requested for your ${params.roleLabel} account (${params.toEmail}).`,
    '',
    `Your 6-character verification code is: ${params.resetCode}`,
    '',
    'This code expires in 30 minutes.',
    'Open the portal "Forgot password?" -> "2. Enter Reset Code" screen and enter this code along with your new password.',
    '',
    'If you did not request this reset, you can safely ignore this email.',
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
      <h2 style="color: #1649c8; margin-bottom: 8px;">Password Reset Verification Code</h2>
      <p>Hello ${escapeHtml(params.fullName || 'Portal Administrator')},</p>
      <p>A password reset was requested for your <strong>${escapeHtml(params.roleLabel)}</strong> account (${escapeHtml(params.toEmail)}).</p>
      <div style="margin: 20px 0; padding: 16px 20px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; text-align: center;">
        <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #1e40af; font-weight: bold;">Verification Code</div>
        <div style="font-size: 28px; font-family: monospace; font-weight: bold; letter-spacing: 6px; color: #0f172a; margin-top: 6px;">${escapeHtml(params.resetCode)}</div>
      </div>
      <p style="font-size: 13px; color: #475569;">This code expires in <strong>30 minutes</strong>. Enter it under <strong>Forgot password? → 2. Enter Reset Code</strong> to set your new password.</p>
      <p style="font-size: 12px; color: #64748b;">If you did not request this reset, please ignore this email.</p>
    </div>
  `;

  try {
    if (smtpConfigured) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: `Data Analyst Portal <${smtpFrom}>`,
        to: params.toEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
      return { sent: true, smtpConfigured: true };
    }

    const sendmailPath = ['/usr/sbin/sendmail', '/usr/lib/sendmail'].find((p) =>
      fs.existsSync(p)
    );
    if (sendmailPath) {
      const transporter = nodemailer.createTransport({
        sendmail: true,
        newline: 'unix',
        path: sendmailPath,
      });
      await transporter.sendMail({
        from: `Data Analyst Portal <${smtpFrom}>`,
        to: params.toEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
      return { sent: true, smtpConfigured: false };
    }

    return { sent: false, smtpConfigured: false, error: 'SMTP_NOT_CONFIGURED' };
  } catch (err) {
    return {
      sent: false,
      smtpConfigured,
      error: err instanceof Error ? err.message : 'Email delivery failed',
    };
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
