'use client';

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import { createGoogleProvider, getFirebaseAuth, isFirebaseConfigured, waitForFirebaseAuthPersistence } from '@/lib/firebase';
import type { AuthMode, UserRole } from '@/lib/db';

const AUTH_REDIRECT_INTENT_KEY = 'firebase_google_auth_intent';

export interface FirebaseGoogleProfile {
  uid: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface FirebaseGoogleAuthIntent {
  role: UserRole;
  mode: AuthMode;
  accessCode?: string;
}

function mapFirebaseUser(user: FirebaseAuthUser): FirebaseGoogleProfile {
  if (!user.email) {
    throw new Error('Firebase did not return a Google email address.');
  }

  return {
    uid: user.uid,
    email: user.email,
    name: user.displayName || user.email.split('@')[0],
    avatarUrl: user.photoURL || undefined,
  };
}

function canUseSessionStorage() {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

export function saveFirebaseGoogleAuthIntent(intent: FirebaseGoogleAuthIntent) {
  if (!canUseSessionStorage()) {
    return;
  }

  window.sessionStorage.setItem(AUTH_REDIRECT_INTENT_KEY, JSON.stringify(intent));
}

export function readFirebaseGoogleAuthIntent(): FirebaseGoogleAuthIntent | null {
  if (!canUseSessionStorage()) {
    return null;
  }

  const raw = window.sessionStorage.getItem(AUTH_REDIRECT_INTENT_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as FirebaseGoogleAuthIntent;
  } catch {
    window.sessionStorage.removeItem(AUTH_REDIRECT_INTENT_KEY);
    return null;
  }
}

export function clearFirebaseGoogleAuthIntent() {
  if (!canUseSessionStorage()) {
    return;
  }

  window.sessionStorage.removeItem(AUTH_REDIRECT_INTENT_KEY);
}

export async function waitForFirebaseUser(): Promise<FirebaseAuthUser | null> {
  if (!isFirebaseConfigured()) {
    return null;
  }

  const auth = getFirebaseAuth();
  await waitForFirebaseAuthPersistence();

  if (auth.currentUser) {
    return auth.currentUser;
  }

  return new Promise(resolve => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      unsubscribe();
      resolve(user);
    }, () => {
      unsubscribe();
      resolve(null);
    });
  });
}

/**
 * Uses signInWithPopup instead of signInWithRedirect.
 * This fixes the redirect-back-to-login bug because the popup
 * returns the user directly without navigating away from the page.
 */
export async function signInWithFirebaseGooglePopup(): Promise<FirebaseGoogleProfile> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured yet.');
  }

  const auth = getFirebaseAuth();
  await waitForFirebaseAuthPersistence();

  const result = await signInWithPopup(auth, createGoogleProvider());

  if (!result?.user) {
    throw new Error('Google sign-in was cancelled or failed.');
  }

  return mapFirebaseUser(result.user);
}

export async function signOutFirebaseUser() {
  if (!isFirebaseConfigured()) {
    return;
  }

  await signOut(getFirebaseAuth());
}
