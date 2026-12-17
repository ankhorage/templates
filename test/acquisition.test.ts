import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from 'bun:test';

import { type AppManifest, isAppManifest, type UiNode } from '@ankhorage/contracts';
import type { InfraAuthSpec } from '@ankhorage/contracts/infra';
import { createZefixPublicRestApi } from '@ankhorage/data-sources';
import { createNavigatorPlan } from '@ankhorage/navigator';

import {
  createTemplateArtifact,
  materializeTemplateRevision,
  resolveTemplate,
  validateTemplateManifest,
} from '../src/index';

function expectCompanySearchSubmission(
  searchBinding: NonNullable<AppManifest['dataBindings']>[string] | undefined,
) {
  const submit = searchBinding?.events?.submit;
  expect(JSON.stringify(searchBinding?.events?.valueChange)).toContain('state.set');
  expect(JSON.stringify(searchBinding?.events?.valueChange)).not.toContain('api.zefix.company');
  const serialized = JSON.stringify(submit);
  expect(serialized).toContain('"key":"name"');
  expect(serialized).toContain('"key":"uid"');
  expect(serialized).toContain('"capability":"state.delete"');
  expect(serialized).toContain('"value":"acquisition.lastSearchMode"');
  expect(JSON.stringify(submit)).toContain('"operator":"neq"');
  expect(JSON.stringify(submit)).toContain('"transforms":["length"]');
}

function findNode(node: UiNode | undefined, id: string): UiNode | undefined {
  if (node?.id === id) return node;
  return node?.children?.map((child) => findNode(child, id)).find(Boolean);
}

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
  expect(Object.keys(manifest.screens)).toEqual(['sign-in', 'acquisition', 'acquisition-list']);
  const serializedAssets = JSON.stringify(artifact.assets);
  expect(serializedAssets).toContain('"mediaId":"acquisition-target"');
  expect(serializedAssets).toContain('"mediaId":"company-placeholder"');
  expect(serializedAssets).toContain('"mediaId":"acquisition-flow-mark"');
  expect(artifact.assets).toHaveLength(3);
  expect(artifact.assets.every((asset) => existsSync(asset.sourcePath))).toBe(true);
  expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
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
      signOutRoute: 'sign-out',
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
});

test('Acquisition declares a Workers and Neon production environment with credential references only', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const { production } = manifest.infra.environments;

  expect(production?.deployment).toEqual({
    runtime: {
      provider: 'workers',
      credentials: { name: 'cloudflare', source: 'control-plane' },
      compatibilityDate: '2026-11-01',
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
    expect(artifact.createdFiles).toContain('assets/images/svg/acquisition-flow-mark.svg');
    expect(existsSync(join(artifact.projectPath, 'assets/images/svg/acquisition-target.svg'))).toBe(
      true,
    );
    expect(
      existsSync(join(artifact.projectPath, 'assets/images/svg/company-placeholder.svg')),
    ).toBe(true);
    expect(
      existsSync(join(artifact.projectPath, 'assets/images/svg/acquisition-flow-mark.svg')),
    ).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('Acquisition wires ZORA name and UID search modes to canonical Zefix operations', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const searchBinding = manifest.dataBindings?.['company-search'];
  const searchButtonBinding = manifest.dataBindings?.['company-search-submit'];
  const serialized = JSON.stringify(searchBinding);

  expect(serialized).toContain('api.zefix.company.search');
  expect(serialized).toContain('api.zefix.company.get-by-uid');
  expect(serialized).toContain('"name"');
  expect(serialized).toContain('"canton"');
  expect(serialized).toContain('"activeOnly"');
  expectCompanySearchSubmission(searchBinding);
  expect(searchButtonBinding?.componentType).toBe('Button');
  expect(searchButtonBinding?.events?.press).toEqual(searchBinding?.events?.submit);
  expect(JSON.stringify(manifest.screens.acquisition)).toContain('"id":"company-search-submit"');
});

test('Acquisition declares filtered Zefix result-slot rows without mixing them with local sample data', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const zefixTable = findNode(manifest.screens.acquisition?.root, 'zefix-search-results');
  if (zefixTable === undefined)
    throw new Error('Acquisition must include the Zefix results table.');

  const serializedTable = JSON.stringify(zefixTable);
  const zefixBinding = manifest.dataBindings?.['zefix-search-results'];

  expect(zefixTable.props?.rows).toEqual([]);
  expect(zefixBinding?.props?.rows).toMatchObject({
    value: {
      kind: 'fallback',
      value: {
        kind: 'filter',
        source: { capability: 'api.zefix.company.search', result: 'acquisition.zefix.search' },
      },
      fallback: { kind: 'literal', value: [] },
    },
    loading: { state: 'loading' },
    empty: { state: 'empty' },
    error: { state: 'error' },
  });
  expect(serializedTable).toContain('"rowKey":"uid"');
  expect(serializedTable).toContain('"value":"name"');
  expect(serializedTable).not.toContain('website');
  expect(serializedTable).not.toContain('contact');
  expect(serializedTable).not.toContain('route');
  expect(serializedTable).not.toContain('wire');
  expect(JSON.stringify(zefixBinding)).not.toContain('wire');
});

test('Acquisition delegates each responsive pane scroll owner to published MasterDetail', () => {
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

  const masterDetail = findNode(manifest.screens.acquisition?.root, 'acquisition-master-detail');

  expect(masterDetail).toMatchObject({
    type: 'MasterDetail',
    props: { activePane: 'master', desktopMode: 'split', masterWidth: 30 },
    children: [
      { type: 'View', props: { accessibilityLabel: 'Company list' } },
      { type: 'View', props: { accessibilityLabel: 'Selected company detail' } },
    ],
  });
  expect(masterDetail?.children?.every(({ type }) => type !== 'ScrollView')).toBe(true);
  expect(manifest.screens.acquisition?.root.props?.scroll).toBe(false);
});

test('Acquisition wraps search controls and filters through the published View contract', () => {
  const root = resolveTemplate('business_productivity', 'acquisition').createAppManifest().screens
    .acquisition?.root;
  const header = findNode(root, 'acquisition-header');
  const searchControls = header?.children?.find(({ id }) => id === 'company-search-controls');
  const filters = findNode(root, 'company-filters');

  expect(searchControls?.props?.wrap).toBe('wrap');
  expect(filters?.props?.wrap).toBe('wrap');
});

test('Acquisition binds the legal-form Select to the released list through a generic project expression', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const screen = manifest.screens.acquisition;
  const legalForm = findNode(screen?.root, 'filter-legal-form');
  const binding = manifest.dataBindings?.['filter-legal-form'];

  expect(JSON.stringify(manifest.infra.apis?.zefix)).toContain('legal-form.list');
  expect(legalForm?.props?.disabled).toBeUndefined();
  expect(screen?.dataLoaders).toEqual([
    { capability: 'api.zefix.legal-form.list', result: 'acquisition.zefix.legalForms' },
  ]);
  expect(binding?.props?.options?.value).toEqual({
    kind: 'project',
    source: { capability: 'api.zefix.legal-form.list', result: 'acquisition.zefix.legalForms' },
    fields: { label: 'name.en', value: 'uid' },
  });
  expect(binding?.events?.valueChange).toHaveLength(1);
});

test('Acquisition composes the AppBar branding through the declarative slot without inventing other regions', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const appBar = manifest.screens.acquisition?.root.children?.[0];

  expect(appBar?.type).toBe('AppBar');
  expect(Object.keys(appBar?.slots ?? {})).toEqual(['branding']);
  expect(appBar?.slots?.branding?.map(({ type }) => type)).toEqual(['Heading']);
});
