import { expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import * as typescript from 'typescript';

const packageRoot = process.cwd();
const nodeBuiltinModuleNames = new Set(
  builtinModules.map((specifier) => specifier.replace(/^node:/u, '')),
);

const containsNodeBuiltinModuleReference = (source: string): boolean => {
  const sourceFile = typescript.createSourceFile(
    'authoring-entrypoint.js',
    source,
    typescript.ScriptTarget.Latest,
    false,
    typescript.ScriptKind.JS,
  );
  let detected = false;

  const visit = (node: typescript.Node): void => {
    if (detected) return;
    const moduleSpecifier = getModuleSpecifier(node);
    if (moduleSpecifier !== undefined && isNodeBuiltinModuleSpecifier(moduleSpecifier)) {
      detected = true;
      return;
    }
    typescript.forEachChild(node, visit);
  };

  visit(sourceFile);
  return detected;
};

const getModuleSpecifier = (node: typescript.Node): string | undefined => {
  if (
    (typescript.isImportDeclaration(node) || typescript.isExportDeclaration(node)) &&
    node.moduleSpecifier !== undefined &&
    typescript.isStringLiteralLike(node.moduleSpecifier)
  ) {
    return node.moduleSpecifier.text;
  }
  if (
    typescript.isImportEqualsDeclaration(node) &&
    typescript.isExternalModuleReference(node.moduleReference) &&
    typescript.isStringLiteralLike(node.moduleReference.expression)
  ) {
    return node.moduleReference.expression.text;
  }
  if (!typescript.isCallExpression(node) || !isModuleLoadExpression(node.expression)) {
    return undefined;
  }
  const [moduleSpecifier] = node.arguments;
  return moduleSpecifier !== undefined && typescript.isStringLiteralLike(moduleSpecifier)
    ? moduleSpecifier.text
    : undefined;
};

const isModuleLoadExpression = (expression: typescript.Expression): boolean =>
  expression.kind === typescript.SyntaxKind.ImportKeyword ||
  (typescript.isIdentifier(expression) && expression.text === 'require') ||
  (typescript.isPropertyAccessExpression(expression) &&
    typescript.isIdentifier(expression.expression) &&
    expression.expression.text === 'module' &&
    expression.name.text === 'require');

const isNodeBuiltinModuleSpecifier = (specifier: string): boolean =>
  nodeBuiltinModuleNames.has(specifier.replace(/^node:/u, ''));

test('allows UiNode object properties named node', () => {
  expect(
    containsNodeBuiltinModuleReference(
      "const projected = { node: { id: 'screen', type: 'Screen' }, 'node:': 'metadata' };",
    ),
  ).toBe(false);
});

test('detects Node builtin imports and module loads', () => {
  for (const source of [
    "import { readFile } from 'node:fs';",
    "export { readFile } from 'node:fs/promises';",
    "import path = require('path');",
    "const filesystem = require('fs');",
    "const filesystem = module.require('node:fs');",
    "const filesystem = await import('node:fs');",
    'import filesystem from `node:fs`;',
    'export { readFile } from `node:fs/promises`;',
    'import filesystem = require(`node:fs`);',
    'const filesystem = require(`node:fs`);',
    'const filesystem = module.require(`node:fs`);',
    'const filesystem = await import(`node:fs`);',
  ]) {
    expect(containsNodeBuiltinModuleReference(source)).toBe(true);
  }
});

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

    expect(containsNodeBuiltinModuleReference(authoringEntrypoint)).toBe(false);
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
