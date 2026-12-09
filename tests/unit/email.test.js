import { afterEach, describe, expect, it } from 'vitest';
import { sendTransactionalEmail } from '../../api/_lib/email.js';

describe('sendTransactionalEmail', () => {
  afterEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  it('fails safely when email provider is not configured', async () => {
    await expect(sendTransactionalEmail({ to: 'student@example.com', subject: 'Verify', text: 'Verify' }))
      .rejects.toThrow('Email delivery is not configured');
  });
});
