import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from 'bun:test';

import {
  createTemplateArtifact,
  materializeTemplateRevision,
  resolveTemplate,
  validateTemplateManifest,
} from '../src/index.js';

const minimalApplicationTemplate = {
  category: 'utilities_tools',
  slug: 'minimal-application',
} as const;

test('Minimal Application is a release-valid generic ZORA starter without optional services', () => {
  const template = resolveTemplate(
    minimalApplicationTemplate.category,
    minimalApplicationTemplate.slug,
  );
  const manifest = template.createAppManifest();

  expect(template).toMatchObject({
    name: 'Minimal Application',
    selector: 'utilities_tools/minimal-application',
    sourceRoot: 'src/templates/categories/utilities-tools/minimal-application',
  });
  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(manifest.navigator).toMatchObject({ initialRouteName: 'home' });
  expect(manifest.screens).toHaveProperty('home');
  expect(manifest.dataSources).toBeUndefined();
  expect(manifest.dataBindings).toBeUndefined();
  expect(manifest.infra.environments.local).toEqual({
    deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } },
  });
  expect(manifest.infra.modules).toEqual({});
});

test('Minimal Application accepts caller identity and materializes through the public revision API', async () => {
  const artifact = createTemplateArtifact({
    ...minimalApplicationTemplate,
    name: 'Caller Application',
    projectSlug: 'caller-application',
  });
  const temporaryRoot = mkdtempSync(join(tmpdir(), 'minimal-application-template-'));

  try {
    expect(artifact.assets).toEqual([]);
    expect(artifact.manifest.metadata).toMatchObject({
      name: 'Caller Application',
      slug: 'caller-application',
    });

    const result = await materializeTemplateRevision({
      cwd: temporaryRoot,
      projectSlug: 'caller-application',
      template: minimalApplicationTemplate,
      manifest: artifact.manifest,
    });

    expect(result.createdFiles).toEqual(['ankh.config.json', 'ankh.template.json', 'README.md']);
    expect(JSON.parse(readFileSync(join(result.projectPath, 'ankh.config.json'), 'utf8'))).toEqual(
      artifact.manifest,
    );
    expect(existsSync(join(result.projectPath, 'assets'))).toBe(false);
  } finally {
    rmSync(temporaryRoot, { force: true, recursive: true });
  }
});
