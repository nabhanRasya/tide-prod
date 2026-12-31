export type AppEntryView = 'landing' | 'onboarding' | 'app';

export interface InitialViewParams {
  search: string;
  hash?: string;
  onboardingDone: boolean;
  hasExistingData: boolean;
  isDesktop?: boolean;
}

/**
 * Resolves which top-level screen Tide Web should render on initial load.
 *
 * Precedence:
 * 1. Explicit `?autostart=1` bypasses landing & onboarding straight to the app shell.
 * 2. Explicit `?view=landing` / `#landing` opens the landing page.
 * 3. Explicit `?view=onboarding` / `#onboarding` opens onboarding on mobile (or app/QuickSetup on desktop).
 * 4. Explicit `?view=app` / `#app` enters the web app (onboarding on mobile if not done & no data; straight to app/QuickSetup on desktop).
 * 5. Returning users (existing data or completed onboarding) go straight to the app.
 * 6. First-time visitors start on the landing page.
 */
export function resolveInitialView(params: InitialViewParams): AppEntryView {
  const qs = new URLSearchParams(params.search || '');
  const hashClean = (params.hash || '').replace(/^#\/?/, '').toLowerCase();

  if (qs.get('autostart') === '1') return 'app';

  const viewParam = (qs.get('view') || '').toLowerCase();
  if (viewParam === 'landing' || hashClean === 'landing') return 'landing';
  if (viewParam === 'onboarding' || hashClean === 'onboarding') {
    return params.isDesktop ? 'app' : 'onboarding';
  }
  if (viewParam === 'app' || hashClean === 'app') {
    return params.onboardingDone || params.hasExistingData || params.isDesktop ? 'app' : 'onboarding';
  }

  if (params.hasExistingData) return 'app';
  if (params.onboardingDone) return 'app';
  return 'landing';
}

/**
 * Returns the target view after the user clicks "Masuk dengan web" from the landing page.
 * Desktop skips onboarding and goes straight to QuickSetup inside the app entry flow.
 */
export function viewAfterLandingEnter(isDesktop = false): AppEntryView {
  return isDesktop ? 'app' : 'onboarding';
}

/**
 * Builds a clean relative URL reflecting the active top-level view without losing other query flags.
 */
export function buildViewUrl(pathname: string, search: string, view: AppEntryView): string {
  const qs = new URLSearchParams(search || '');
  qs.delete('autostart');
  if (view === 'landing') {
    qs.delete('view');
  } else {
    qs.set('view', view);
  }
  const str = qs.toString();
  return `${pathname}${str ? `?${str}` : ''}`;
}
