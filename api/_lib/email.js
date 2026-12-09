import { requireEnv } from './env.js';

export async function sendTransactionalEmail({ to, subject, text, html }) {
  let apiKey;
  let from;
  try {
    apiKey = requireEnv('RESEND_API_KEY');
    from = requireEnv('EMAIL_FROM');
  } catch {
    throw new Error('Email delivery is not configured');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });
  if (!response.ok) throw new Error('Email delivery failed');
}
