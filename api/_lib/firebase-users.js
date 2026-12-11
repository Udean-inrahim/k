import { getDb } from './db.js';

export async function resolveFirebaseUser({ uid, email, emailVerified }) {
  if (typeof uid !== 'string' || !uid.trim()) throw new Error('Firebase UID required');
  if (typeof email !== 'string' || !email.trim()) throw new Error('Firebase email required');

  const normalizedEmail = email.trim().toLowerCase();
  try {
    const rows = await getDb()`
    INSERT INTO users (email, email_normalized, email_verified_at, firebase_uid)
    VALUES (${email.trim()}, ${normalizedEmail}, ${emailVerified ? new Date().toISOString() : null}, ${uid})
    ON CONFLICT (firebase_uid) WHERE firebase_uid IS NOT NULL DO UPDATE SET
      email = EXCLUDED.email,
      email_normalized = EXCLUDED.email_normalized,
      email_verified_at = EXCLUDED.email_verified_at,
      updated_at = now()
    RETURNING id, firebase_uid, email, email_verified_at
    `;
    return rows[0];
  } catch (error) {
    if (error?.code === '23505') {
      const conflict = new Error('Firebase identity unavailable');
      conflict.code = 'FIREBASE_IDENTITY_CONFLICT';
      throw conflict;
    }
    throw error;
  }
}
