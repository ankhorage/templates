import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

type RunCommand = (command: string, arguments_: readonly string[], cwd: string) => string;

/*** Verify the packed root API stays safely typed for strict NodeNext consumers. */
export function assertPackedConsumerTypeProof(consumerDirectory: string, run: RunCommand): void {
  writeConsumerProofSources(consumerDirectory);
  run('node', ['flow-contracts.mjs'], consumerDirectory);
  run('bun', ['flow-contracts.mjs'], consumerDirectory);
  runNodeNextTypecheck(consumerDirectory, run);
  run('node', ['node_modules/eslint/bin/eslint.js', 'flow-contracts.ts'], consumerDirectory);
}

/*** Run strict NodeNext compilation against the packed root API. */
function runNodeNextTypecheck(consumerDirectory: string, run: RunCommand): void {
  run(
    'node',
    [
      'node_modules/typescript/bin/tsc',
      '--noEmit',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--target',
      'ES2022',
      '--project',
      'tsconfig.json',
    ],
    consumerDirectory,
  );
}

/*** Write strict NodeNext and typed ESLint consumer proofs against the packed root API. */
function writeConsumerProofSources(consumerDirectory: string): void {
  writeFileSync(
    join(consumerDirectory, 'flow-contracts.mjs'),
    [
      "import '@ankhorage/contracts/flow';",
      "import { materializeTemplateRevision, resolveTemplate } from '@ankhorage/templates';",
      "if (typeof materializeTemplateRevision !== 'function' || typeof resolveTemplate !== 'function') {",
      "  throw new Error('Templates root materialization API is unavailable.');",
      '}',
    ].join('\n'),
  );
  writeFileSync(
    join(consumerDirectory, 'flow-contracts.ts'),
    [
      "import '@ankhorage/contracts/flow';",
      "import type { FlowDefinition } from '@ankhorage/contracts/flow';",
      "import { materializeTemplateRevision, resolveTemplate } from '@ankhorage/templates';",
      "const workflow: FlowDefinition = { id: 'packed-template-workflow', version: 1, title: 'Packed template workflow', nodes: [], edges: [], triggers: [{ id: 'manual', kind: 'manual' }] };",
      "const template = resolveTemplate('utilities_tools', 'minimal-application');",
      'const manifest = template.createAppManifest();',
      'const materialize: typeof materializeTemplateRevision = materializeTemplateRevision;',
      'void workflow;',
      'void manifest;',
      'void materialize;',
    ].join('\n'),
  );
  writeFileSync(
    join(consumerDirectory, 'tsconfig.json'),
    '{"compilerOptions":{"module":"NodeNext","moduleResolution":"NodeNext","strict":true,"target":"ES2022","types":["node"]}}',
  );
  writeFileSync(
    join(consumerDirectory, 'eslint.config.mjs'),
    "import tseslint from 'typescript-eslint';\nexport default tseslint.config({ files: ['flow-contracts.ts'], extends: [tseslint.configs.recommendedTypeChecked], languageOptions: { parserOptions: { projectService: true } }, rules: { '@typescript-eslint/no-unsafe-assignment': 'error', '@typescript-eslint/no-unsafe-call': 'error', '@typescript-eslint/no-unsafe-member-access': 'error' } });",
  );
}
