import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { firebaseAdminConfig } from './env.js';

function firebaseAdminAuth() {
  const { projectId, clientEmail, privateKey } = firebaseAdminConfig();

  const app = getApps()[0] || initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    projectId,
  });
  return getAuth(app);
}

export async function verifyFirebaseRequest(request) {
  const authorization = request.headers.get?.('authorization') || request.headers.authorization || '';
  const match = /^Bearer ([^\s]+)$/.exec(authorization);
  if (!match) return null;

  try {
    const claims = await firebaseAdminAuth().verifyIdToken(match[1], true);
    if (typeof claims.uid !== 'string' || typeof claims.email !== 'string') return null;
    return {
      uid: claims.uid,
      email: claims.email,
      emailVerified: claims.email_verified === true,
    };
  } catch {
    return null;
  }
}
