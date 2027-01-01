import test from 'node:test';
import assert from 'node:assert/strict';
import {buildViewUrl, resolveInitialView, viewAfterLandingEnter} from './viewRoute';

test('first-time visitor lands on landing page by default', () => {
  assert.equal(
    resolveInitialView({search: '', hash: '', onboardingDone: false, hasExistingData: false}),
    'landing',
  );
});

test('returning user or completed onboarding goes straight to app', () => {
  assert.equal(
    resolveInitialView({search: '', hash: '', onboardingDone: true, hasExistingData: false}),
    'app',
  );
  assert.equal(
    resolveInitialView({search: '', hash: '', onboardingDone: false, hasExistingData: true}),
    'app',
  );
});

test('autostart query param bypasses landing and onboarding', () => {
  assert.equal(
    resolveInitialView({
      search: '?autostart=1',
      hash: '#landing',
      onboardingDone: false,
      hasExistingData: false,
    }),
    'app',
  );
});

test('explicit view query and hash parameters route cleanly', () => {
  assert.equal(
    resolveInitialView({search: '?view=onboarding', onboardingDone: true, hasExistingData: true}),
    'onboarding',
  );
  assert.equal(
    resolveInitialView({search: '', hash: '#onboarding', onboardingDone: true, hasExistingData: true}),
    'onboarding',
  );
  assert.equal(
    resolveInitialView({search: '?view=landing', onboardingDone: true, hasExistingData: true}),
    'landing',
  );
  assert.equal(
    resolveInitialView({search: '?view=app', onboardingDone: false, hasExistingData: false}),
    'onboarding',
  );
});

test('clicking Masuk dengan web routes directly to onboarding on both mobile and desktop', () => {
  assert.equal(viewAfterLandingEnter(false), 'onboarding');
  assert.equal(viewAfterLandingEnter(true), 'onboarding');
});

test('desktop also shows onboarding for explicit app (when new) and onboarding routes', () => {
  assert.equal(
    resolveInitialView({
      search: '?view=app',
      onboardingDone: false,
      hasExistingData: false,
      isDesktop: true,
    }),
    'onboarding',
  );
  assert.equal(
    resolveInitialView({
      search: '?view=onboarding',
      onboardingDone: true,
      hasExistingData: true,
      isDesktop: true,
    }),
    'onboarding',
  );
});

test('buildViewUrl updates view param cleanly and drops autostart', () => {
  assert.equal(buildViewUrl('/', '?autostart=1&lang=id', 'onboarding'), '/?lang=id&view=onboarding');
  assert.equal(buildViewUrl('/', '?view=onboarding&lang=id', 'landing'), '/?lang=id');
  assert.equal(buildViewUrl('/', '', 'app'), '/?view=app');
});
