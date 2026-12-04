import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from 'bun:test';

const packageRoot = process.cwd();

test('a fresh packed consumer imports root materialization APIs through native Node ESM', () => {
  const consumerRoot = mkdtempSync(join(tmpdir(), 'templates-node-esm-'));
  const packDirectory = join(consumerRoot, 'pack');

  try {
    mkdirSync(packDirectory);
    const tarball = execFileSync(
      'npm',
      ['pack', '--ignore-scripts', '--dry-run=false', '--pack-destination', packDirectory],
      {
        cwd: packageRoot,
        encoding: 'utf8',
      },
    ).trim();
    writeFileSync(
      join(consumerRoot, 'package.json'),
      JSON.stringify({ name: 'templates-node-esm-consumer', private: true, version: '0.0.0' }),
    );
    const consumerNodeModules = join(consumerRoot, 'node_modules');
    mkdirSync(join(consumerNodeModules, '@ankhorage'), { recursive: true });
    execFileSync('tar', ['-xzf', join(packDirectory, tarball), '-C', consumerNodeModules]);
    renameSync(
      join(consumerNodeModules, 'package'),
      join(consumerNodeModules, '@ankhorage', 'templates'),
    );
    const output = execFileSync(
      'node',
      [
        '--input-type=module',
        '--eval',
        "import { materializeTemplateRevision, resolveTemplate } from '@ankhorage/templates'; if (typeof materializeTemplateRevision !== 'function' || typeof resolveTemplate !== 'function') throw new Error('Missing root materialization API'); console.log('ok');",
      ],
      { cwd: consumerRoot, encoding: 'utf8' },
    );
    expect(output.trim()).toBe('ok');
  } finally {
    rmSync(consumerRoot, { force: true, recursive: true });
  }
}, 120_000);

test('a fresh packed consumer resolves the portable authoring entrypoint without Node project code', () => {
  const consumerRoot = mkdtempSync(join(tmpdir(), 'templates-portable-authoring-'));
  const packDirectory = join(consumerRoot, 'pack');

  try {
    mkdirSync(packDirectory);
    const tarball = execFileSync(
      'npm',
      ['pack', '--ignore-scripts', '--dry-run=false', '--pack-destination', packDirectory],
      { cwd: packageRoot, encoding: 'utf8' },
    ).trim();
    writeFileSync(
      join(consumerRoot, 'package.json'),
      JSON.stringify({ name: 'templates-authoring-consumer', private: true, version: '0.0.0' }),
    );
    const consumerNodeModules = join(consumerRoot, 'node_modules');
    mkdirSync(join(consumerNodeModules, '@ankhorage'), { recursive: true });
    execFileSync('tar', ['-xzf', join(packDirectory, tarball), '-C', consumerNodeModules]);
    renameSync(
      join(consumerNodeModules, 'package'),
      join(consumerNodeModules, '@ankhorage', 'templates'),
    );
    const authoringEntrypoint = readFileSync(
      join(consumerNodeModules, '@ankhorage', 'templates', 'dist/authoring/index.js'),
      'utf8',
    );

    expect(authoringEntrypoint).not.toContain('node:');
    expect(authoringEntrypoint).not.toContain('fileURLToPath');
    expect(authoringEntrypoint).not.toContain('projectSeed');
    expect(authoringEntrypoint).not.toContain('catalog.generated');
    const output = execFileSync(
      'node',
      [
        '--input-type=module',
        '--eval',
        "import { resolveManifestUiNode, updateManifestUiNodeProperty } from '@ankhorage/templates/authoring'; if (typeof resolveManifestUiNode !== 'function' || typeof updateManifestUiNodeProperty !== 'function') throw new Error('Missing portable authoring APIs'); console.log('ok');",
      ],
      { cwd: consumerRoot, encoding: 'utf8' },
    );
    expect(output.trim()).toBe('ok');
  } finally {
    rmSync(consumerRoot, { force: true, recursive: true });
  }
}, 120_000);
