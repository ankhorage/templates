import { expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { isAppManifest } from '@ankhorage/contracts';
import type { InfraAuthSpec } from '@ankhorage/contracts/infra';
import { createLindasZefixOpenDataApi, createZefixPublicRestApi } from '@ankhorage/data-sources';
import { createNavigatorPlan } from '@ankhorage/navigator';

import {
  createTemplateArtifact,
  materializeTemplateRevision,
  resolveTemplate,
  validateTemplateManifest,
} from '../src/index';

test('Acquisition registers one portable draft manifest with its bundled design asset', () => {
  const template = resolveTemplate('business_productivity', 'acquisition');
  const manifest = template.createAppManifest();
  const artifact = createTemplateArtifact({
    category: 'business_productivity',
    slug: 'acquisition',
  });

  expect(template).toMatchObject({
    selector: 'business_productivity/acquisition',
    sourceRoot: 'src/templates/categories/business-productivity/acquisition',
  });
  const serializedAssets = JSON.stringify(artifact.assets);
  expect(serializedAssets).toContain('"mediaId":"acquisition-target"');
  expect(serializedAssets).toContain('"mediaId":"company-placeholder"');
  expect(serializedAssets).toContain('"mediaId":"acquisition-sidebar-wave"');
  expect(artifact.assets).toHaveLength(3);
  expect(artifact.assets.every((asset) => existsSync(asset.sourcePath))).toBe(true);
  expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
});

test('Acquisition branding mark uses the sidebar foreground in both themes', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const svg = readFileSync(
    join(
      import.meta.dir,
      '../src/templates/categories/business-productivity/acquisition/assets/images/svg/acquisition-target.svg',
    ),
    'utf8',
  );

  expect(manifest.themes.acquisition?.colors?.definitions['sidebar-text']).toBe('#F8F7FF');
  expect(manifest.themes.acquisition?.navigation?.light?.foreground).toEqual({
    color: 'sidebar-text',
    step: 500,
  });
  expect(manifest.themes.acquisition?.navigation?.dark?.foreground).toEqual({
    color: 'sidebar-text',
    step: 500,
  });
  expect(svg).toContain('stroke="#F8F7FF"');
  expect(svg).toContain('fill="#F8F7FF"');
  expect(svg).not.toContain('currentColor');
});

test('Acquisition uses separate Neon development and production databases and Neon Auth without Vault or public sign-up', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const vendor = manifest.infra.apis?.zefix;
  const { local, production } = manifest.infra.environments;
  expect(local.deployment).toEqual({
    compute: { provider: 'local' },
    runtime: { provider: 'minikube' },
  });
  expect(local.database).toMatchObject({
    provider: 'neon',
    branch: { name: 'development' },
    database: { name: 'acquisition' },
  });
  expect(production?.database).toMatchObject({
    provider: 'neon',
    branch: { name: 'production' },
    database: { name: 'acquisition' },
  });
  const expectedAuth: InfraAuthSpec = {
    provider: 'neon',
    scope: 'global',
    flow: {
      forgotPasswordRoute: 'forgot-password',
      postSignInRoute: '/',
      signInRoute: 'sign-in',
      signOutRoute: 'sign-in',
      unauthorizedRoute: 'sign-in',
    },
    signIn: { identifiers: ['email'] },
    profile: { fields: ['email', 'firstName', 'lastName'] },
  };
  expect(local.auth).toEqual(expectedAuth);
  expect(production?.auth).toEqual(expectedAuth);
  expect(local).not.toHaveProperty('secretStore');
  expect(local).not.toHaveProperty('graphDatabase');
  expect(local).not.toHaveProperty('objectStorage');
  expect(vendor).toEqual(createZefixPublicRestApi());
  expect(manifest.infra.apis?.['lindas-zefix']).toMatchObject({
    id: createLindasZefixOpenDataApi().id,
    baseUrl: createLindasZefixOpenDataApi().baseUrl,
  });
  const serialized = JSON.stringify(manifest);
  expect(serialized).not.toContain('supabase');
  expect(serialized).not.toContain('signUp');
  expect(serialized).not.toContain('ZEFIX_USERNAME');
  expect(serialized).not.toContain('ZEFIX_PASSWORD');
  expect(serialized).not.toContain('neo4j');
  expect(isAppManifest(JSON.parse(serialized))).toBe(true);
});

test('Acquisition declares a SignInForm screen, sign-in route, auth action and post-login navigation', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const { local, production } = manifest.infra.environments;
  const signIn = manifest.screens['sign-in'];

  expect(JSON.stringify(signIn)).toContain('"type":"SignInForm"');
  expect(JSON.stringify(signIn)).toContain('"id":"sign-in-form"');
  expect(JSON.stringify(manifest.navigator.routes)).toContain(
    '"name":"sign-in","path":"/sign-in","label":"Sign in","screenId":"sign-in"',
  );
  expect(local.auth?.flow?.signInRoute).toBe('sign-in');
  expect(local.auth?.flow?.postSignInRoute).toBe('/');
  const events = manifest.dataBindings?.['sign-in-form']?.events?.submit ?? [];
  expect(events[0]?.target).toMatchObject({
    capability: 'auth.signIn',
    result: 'acquisition.auth.signIn',
  });
  expect(events[1]?.target).toMatchObject({
    capability: 'navigator.navigate',
    input: { route: { kind: 'literal', value: production?.auth?.flow?.postSignInRoute } },
  });
  // Navigation only follows a successful sign-in result.
  expect(events[1]?.when).toMatchObject({ operator: 'exists' });
  expect(JSON.stringify(manifest.screens['sign-in'])).not.toContain('signUp');
  expect(isAppManifest(JSON.parse(JSON.stringify(manifest)))).toBe(true);
});

test('Acquisition local and production environments share no data, authentication or runtime configuration', () => {
  const { local, production } = resolveTemplate(
    'business_productivity',
    'acquisition',
  ).createAppManifest().infra.environments;

  expect(local.database).not.toEqual(production?.database);
  expect(local.database).toMatchObject({ provider: 'neon', branch: { name: 'development' } });
  expect(production?.database).toMatchObject({ provider: 'neon', branch: { name: 'production' } });
  expect(local.deployment.runtime.provider).toBe('minikube');
  expect(production?.deployment.runtime.provider).toBe('workers');
  expect(local.deployment).not.toHaveProperty('runtime.secrets');
  // Each environment owns its Neon Auth state through its own branch and its own auth object.
  expect(local.auth).toEqual(production?.auth);
  expect(local.auth).not.toBe(production?.auth);
  expect(local.auth?.flow).not.toBe(production?.auth?.flow);
  expect(local.database).not.toBe(production?.database);
  expect(local.database).toMatchObject({
    connection: {
      credentials: { name: 'neon-database-url-development', source: 'control-plane' },
    },
  });
  expect(production?.database).not.toHaveProperty('connection');
});

test('Acquisition declares a Workers and Neon production environment with credential references only', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const { production } = manifest.infra.environments;

  expect(production?.deployment).toEqual({
    runtime: {
      provider: 'workers',
      credentials: { name: 'cloudflare', source: 'control-plane' },
      compatibilityDate: '2026-12-31',
      domain: 'acquisition.ankhorage.com',
      assets: { directory: 'dist/web' },
      apiRoutes: ['/api/*'],
      secrets: {
        DATABASE_URL: { name: 'neon-database-url', source: 'control-plane' },
        ZEFIX_CREDENTIALS: { name: 'zefix-credentials', source: 'control-plane' },
        ANKH_AUTH_ALLOWED_SUBJECTS: {
          name: 'acquisition-allowed-subjects',
          source: 'control-plane',
        },
      },
    },
  });
  expect(production?.database).toMatchObject({
    provider: 'neon',
    branch: { name: 'production' },
    database: { name: 'acquisition' },
  });
  expect(production).not.toHaveProperty('secretStore');
  expect(isAppManifest(JSON.parse(JSON.stringify(manifest)))).toBe(true);
});

test('Acquisition materializes its canonical ankh.config.json and bundled SVG unchanged', async () => {
  const root = mkdtempSync(join(tmpdir(), 'acquisition-template-'));
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();

  try {
    const artifact = await materializeTemplateRevision({
      cwd: root,
      projectSlug: 'acquisition-preview',
      template: { category: 'business_productivity', slug: 'acquisition' },
      manifest,
    });
    const generated = JSON.parse(
      readFileSync(join(artifact.projectPath, 'ankh.config.json'), 'utf8'),
    ) as unknown;

    expect(isAppManifest(generated)).toBe(true);
    expect(generated).toEqual(manifest);
    expect(artifact.createdFiles).toContain('assets/images/svg/acquisition-target.svg');
    expect(artifact.createdFiles).toContain('assets/images/svg/company-placeholder.svg');
    expect(existsSync(join(artifact.projectPath, 'assets/images/svg/acquisition-target.svg'))).toBe(
      true,
    );
    expect(
      existsSync(join(artifact.projectPath, 'assets/images/svg/company-placeholder.svg')),
    ).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('Acquisition composes the AppBar search slot and one filter surface without input cards', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const appBar = manifest.screens.acquisition?.root.children?.[0];
  const serialized = JSON.stringify(manifest.screens.acquisition);

  expect(appBar?.type).toBe('AppBar');
  expect(Object.keys(appBar?.slots ?? {})).toEqual(['branding', 'search', 'actions']);
  expect(appBar?.slots?.search).toMatchObject([
    { type: 'SearchInput', props: { clearable: true } },
  ]);
  expect(appBar?.slots?.actions?.[0]).toMatchObject({
    type: 'Popover',
    props: { presentation: 'responsive', triggerIcon: { name: 'filter-outline' } },
  });
  expect(serialized).not.toContain('"type":"Card","props":{"title":"Location');
  expect(serialized).not.toContain('search-mode');
  expect(serialized).not.toContain('Clear legal form');
  expect(serialized).not.toContain('Ankhorage Flow');
});

test('Acquisition passes template validation with no missing elements', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const result = validateTemplateManifest(manifest, 'draft');
  const plan = createNavigatorPlan(manifest.navigator, {
    platform: 'android',
    responsiveSize: 'compact',
    expoRouterVersion: '57.0.18',
  });

  expect(plan.diagnostics.filter(({ severity }) => severity === 'error')).toEqual([]);
  expect(result.status).toBe('ready');
  expect(result.diagnostics.filter(({ code }) => code === 'missing-element')).toEqual([]);
});
