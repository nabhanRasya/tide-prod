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

async function mapSubmissionError(error: unknown, path: string): Promise<never> {
  let firebase: typeof import('../lib/firebase');
  try {
    firebase = await import('../lib/firebase');
  } catch (dependencyError) {
    throw new SubmissionError(
      'submit_failed',
      dependencyError instanceof Error ? dependencyError.message : 'Submit failed',
    );
  }

  try {
    firebase.handleFirestoreError(error, firebase.OperationType.CREATE, path);
  } catch (wrapped) {
    if (firebase.isQuotaExceededError(error) || firebase.isQuotaExceededError(wrapped)) {
      throw new SubmissionError('quota_exceeded', 'Quota exceeded');
    }
    throw new SubmissionError('submit_failed', wrapped instanceof Error ? wrapped.message : 'Submit failed');
  }

  throw new SubmissionError('submit_failed', 'Submit failed');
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
    const [firestore, firebase] = await Promise.all([
      import('firebase/firestore'),
      import('../lib/firebase'),
    ]);
    await firestore.addDoc(firestore.collection(firebase.db, path), {
      email,
      platform,
      locale,
      source,
      createdAt: firestore.serverTimestamp(),
    });
    return email;
  } catch (error) {
    return mapSubmissionError(error, path);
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
    const [firestore, firebase] = await Promise.all([
      import('firebase/firestore'),
      import('../lib/firebase'),
    ]);
    await firestore.addDoc(firestore.collection(firebase.db, path), {
      email,
      locale,
      createdAt: firestore.serverTimestamp(),
    });
    return email;
  } catch (error) {
    return mapSubmissionError(error, path);
  }
}
