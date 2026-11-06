// src/services/email.ts
import { appConfig } from '../lib/config';
import { createLogger } from '../lib/logger';

const log = createLogger('email');

export interface SendOtpEmailParams {
  to: string;
  code: string;
}

export async function sendOtpEmail(params: SendOtpEmailParams): Promise<{ sent: boolean; method: string }> {
  const { to, code } = params;
  const apiKey = appConfig.emailProviderApiKey;
  const from = appConfig.emailFrom || 'Self Library <onboarding@resend.dev>';

  // 1. If API key is provided and is Resend (starts with 're_')
  if (apiKey && apiKey.startsWith('re_')) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: `${code} is your Self Library login code`,
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <h2 style="color: #0f172a; margin-bottom: 8px;">Self Library Login</h2>
              <p style="color: #475569; font-size: 15px;">Your one-time login verification code is:</p>
              <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 16px; text-align: center; margin: 24px 0;">
                <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0284c7;">${code}</span>
              </div>
              <p style="color: #64748b; font-size: 13px;">This code expires in 10 minutes. If you did not request this code, you can safely ignore this email.</p>
            </div>
          `,
        }),
      });

      if (res.ok) {
        log.info({ to }, 'Email OTP sent successfully via Resend');
        return { sent: true, method: 'resend' };
      }

      const errText = await res.text().catch(() => '');
      log.error({ status: res.status, errText }, 'Resend API error');
    } catch (err) {
      log.error({ err }, 'Failed to deliver OTP via Resend');
    }
  }

  // 2. Dev mode / Local fallback: print clearly in terminal console
  console.log('\n======================================================');
  console.log('       [EMAIL SERVICE - ONE TIME PASSWORD]');
  console.log(`  To:      ${to}`);
  console.log(`  Code:    ${code}`);
  console.log('  Expires: in 10 minutes');
  console.log('======================================================\n');

  return { sent: true, method: 'console_dev' };
}

