import { expect, test } from 'bun:test';

import { isAppManifest } from '@ankhorage/contracts';

import createAppManifest from '../src/templates/categories/business-productivity/urban-water-monitor/createAppManifest.js';

test('UWM auth routes follow confirmed Supabase capability results', () => {
  const manifest = createAppManifest();
  const flow = manifest.infra.environments.local.auth?.flow;
  const routes = JSON.stringify(manifest.navigator.routes);
  const signIn = manifest.dataBindings?.['uwm-sign-in-form']?.events?.submit ?? [];

  expect(flow).toEqual({
    signInRoute: 'sign-in',
    signOutRoute: 'sign-in',
    postSignInRoute: '/monitoring-context',
    unauthorizedRoute: 'sign-in',
  });
  expect(routes).toContain('"name":"sign-in","path":"/sign-in","screenId":"sign-in"');
  expect(signIn[0]?.target).toMatchObject({ capability: 'auth.signIn' });
  expect(signIn[1]?.target).toMatchObject({
    capability: 'navigator.navigate',
    input: { route: { kind: 'literal', value: flow?.postSignInRoute } },
  });
  expect(signIn[1]?.when).toMatchObject({
    source: { capability: 'auth.signIn', result: 'uwm.auth.signIn' },
    operator: 'exists',
  });
  expect(isAppManifest(JSON.parse(JSON.stringify(manifest)))).toBe(true);
});

test('UWM signs out before returning to the declared sign-in route', () => {
  const manifest = createAppManifest();
  const signOut = manifest.dataBindings?.['profile-sign-out']?.events?.press ?? [];

  expect(signOut[0]?.target).toMatchObject({ capability: 'auth.signOut' });
  expect(signOut[1]?.target).toMatchObject({
    capability: 'navigator.navigate',
    input: { route: { kind: 'literal', value: '/sign-in' } },
  });
  expect(signOut[1]?.when).toMatchObject({
    source: { capability: 'auth.signOut', result: 'uwm.auth.signOut' },
    operator: 'exists',
  });
});

test('UWM auth bindings expose loading and error states', () => {
  const manifest = createAppManifest();

  expect(manifest.dataBindings?.['sign-in-status']?.props?.text?.loading?.state).toBe('loading');
  expect(manifest.dataBindings?.['sign-in-status']?.props?.text?.error?.state).toBe('error');
});

test('UWM sign-out binding exposes loading and error states', () => {
  const manifest = createAppManifest();

  expect(manifest.dataBindings?.['profile-sign-out-status']?.props?.text?.loading?.state).toBe(
    'loading',
  );
  expect(manifest.dataBindings?.['profile-sign-out-status']?.props?.text?.error?.state).toBe(
    'error',
  );
});

test('UWM More does not present demonstration records as an authenticated identity', () => {
  const manifest = createAppManifest();

  expect(manifest.screens['sign-in']).toBeDefined();
  expect(JSON.stringify(manifest.screens.profile)).not.toContain('Taylor Kim');
  expect(JSON.stringify(manifest.screens.profile)).not.toContain('City Volunteer');
  expect(JSON.stringify(manifest.screens.profile)).not.toContain('profile-counters');
  expect(JSON.stringify(manifest)).not.toContain('uwm-profile-taylor');
});

test('UWM monitoring context displays only host-provided project, environment and roles', () => {
  const manifest = createAppManifest();
  const capability = 'api.urban-water-monitor.projects.uwm.context.read';
  const context = manifest.screens['monitoring-context'];
  const projectAccess = manifest.screens['project-access'];

  expect(manifest.requires?.capabilities).toContainEqual({
    capability: 'projects.uwm.context.read',
    provider: { packageName: '@ankhorage/projects' },
  });
  expect(context?.dataLoaders).toContainEqual({ capability, result: 'uwmMonitoring.context' });
  expect(projectAccess?.dataLoaders).toContainEqual({
    capability,
    result: 'uwmMonitoring.context',
  });
  for (const prefix of ['onboarding', 'project-access']) {
    expect(manifest.dataBindings?.[`${prefix}-project`]?.props?.text?.value).toEqual({
      capability,
      result: 'uwmMonitoring.context',
      path: 'data.projectId',
    });
    expect(manifest.dataBindings?.[`${prefix}-environment`]?.props?.text?.value).toEqual({
      capability,
      result: 'uwmMonitoring.context',
      path: 'data.environmentId',
    });
    expect(
      JSON.stringify(
        manifest.screens[prefix === 'onboarding' ? 'monitoring-context' : 'project-access'],
      ),
    ).toContain('data.roles');
  }
  expect(JSON.stringify([context, projectAccess])).not.toContain('Select');
  expect(JSON.stringify([context, projectAccess])).not.toContain('member permissions');
});
