import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
const configKeys = {
  apiKey: 'AIzaSyDBXXHF84QKkTVYJepuZ21RUaJyG5ehKWE',
  authDomain: 'techquiz-979c9.firebaseapp.com',
  projectId: 'techquiz-979c9',
  appId: '1:463132932188:web:d32ff007ee6857930fce99',
};

const app = getApps().length ? getApp() : initializeApp(configKeys);

export const auth = app ? getAuth(app) : null;
