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

export function authorizationHeader(request) {
  return request.headers.get?.('authorization') || request.headers.authorization || '';
}

export async function verifyFirebaseRequest(request) {
  const match = /^Bearer ([^\s]+)$/.exec(authorizationHeader(request));
  if (!match) return null;

  const auth = firebaseAdminAuth();
  try {
    const claims = await auth.verifyIdToken(match[1], true);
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
