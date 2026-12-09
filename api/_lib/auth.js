import { resolveFirebaseUser } from './firebase-users.js';
import { verifyFirebaseRequest } from './firebase-admin.js';

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function requireUser(request) {
  const identity = await verifyFirebaseRequest(request);
  if (!identity) return null;
  let user;
  try { user = await resolveFirebaseUser(identity); }
  catch (error) {
    if (error?.code === 'FIREBASE_IDENTITY_CONFLICT') return null;
    throw new Error('Identity resolution unavailable');
  }
  return { ...user, emailVerified: identity.emailVerified };
}

export async function requireUserOrNull(request) {
  try { return await requireUser(request); }
  catch { return null; }
}
