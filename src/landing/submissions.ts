import {addDoc, collection, serverTimestamp} from 'firebase/firestore';
import {OperationType, db, handleFirestoreError, isQuotaExceededError} from '../lib/firebase';

export type WaitlistPlatform = 'ios' | 'android' | 'both';
export type Locale = 'id' | 'en';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const EMAIL_MIN_LENGTH = 5;
export const EMAIL_MAX_LENGTH = 160;
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
export const PLATFORM_PATTERN = /^(ios|android|both)$/;
export const LOCALE_PATTERN = /^(id|en)$/;
export const SOURCE_MIN_LENGTH = 2;
export const SOURCE_MAX_LENGTH = 40;
export const SOURCE_PATTERN = /^[a-z0-9_\-]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, EMAIL_MAX_LENGTH);
}

export function validateEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return (
    email.length >= EMAIL_MIN_LENGTH &&
    email.length <= EMAIL_MAX_LENGTH &&
    EMAIL_PATTERN.test(email)
  );
}

function sanitizeSource(source: string): string {
  const cleaned = source.trim().toLowerCase().replace(/[^a-z0-9_\-]/g, '_').slice(0, SOURCE_MAX_LENGTH);
  return SOURCE_PATTERN.test(cleaned) && cleaned.length >= SOURCE_MIN_LENGTH ? cleaned : 'landing_cta';
}

export class SubmissionError extends Error {
  readonly code: 'invalid_email' | 'quota_exceeded' | 'submit_failed';

  constructor(code: 'invalid_email' | 'quota_exceeded' | 'submit_failed', message: string) {
    super(message);
    this.code = code;
  }
}

export async function submitWaitlistEntry(params: {
  email: string;
  platform: WaitlistPlatform;
  locale: Locale;
  source: string;
}): Promise<string> {
  const email = normalizeEmail(params.email);
  if (!validateEmail(email)) {
    throw new SubmissionError('invalid_email', 'Invalid email address');
  }

  const platform: WaitlistPlatform = PLATFORM_PATTERN.test(params.platform) ? params.platform : 'both';
  const locale: Locale = LOCALE_PATTERN.test(params.locale) ? params.locale : 'id';
  const source = sanitizeSource(params.source);

  const path = 'waitlist_entries';
  try {
    await addDoc(collection(db, path), {
      email,
      platform,
      locale,
      source,
      createdAt: serverTimestamp(),
    });
    return email;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrapped) {
      if (isQuotaExceededError(error) || isQuotaExceededError(wrapped)) {
        throw new SubmissionError('quota_exceeded', 'Quota exceeded');
      }
      throw new SubmissionError('submit_failed', wrapped instanceof Error ? wrapped.message : 'Submit failed');
    }
  }
}

export async function submitNewsletterSubscriber(params: {
  email: string;
  locale: Locale;
}): Promise<string> {
  const email = normalizeEmail(params.email);
  if (!validateEmail(email)) {
    throw new SubmissionError('invalid_email', 'Invalid email address');
  }

  const locale: Locale = LOCALE_PATTERN.test(params.locale) ? params.locale : 'id';
  const path = 'newsletter_subscribers';
  try {
    await addDoc(collection(db, path), {
      email,
      locale,
      createdAt: serverTimestamp(),
    });
    return email;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch (wrapped) {
      if (isQuotaExceededError(error) || isQuotaExceededError(wrapped)) {
        throw new SubmissionError('quota_exceeded', 'Quota exceeded');
      }
      throw new SubmissionError('submit_failed', wrapped instanceof Error ? wrapped.message : 'Submit failed');
    }
  }
}
