import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

/*** Assert that a packed consumer can import and type-check the public Flow contract. */
export function assertPublishedFlowContractsAreConsumable(input: {
  readonly consumerDirectory: string;
  readonly run: (command: string, arguments_: readonly string[], cwd: string) => string;
}): void {
  writeFileSync(
    join(input.consumerDirectory, 'flow-contracts.mjs'),
    "import '@ankhorage/contracts/flow';\n",
  );
  writeFileSync(
    join(input.consumerDirectory, 'flow-contracts.ts'),
    [
      "import '@ankhorage/contracts/flow';",
      "import type { FlowDefinition } from '@ankhorage/contracts/flow';",
      "const workflow: FlowDefinition = { id: 'packed-template-workflow', version: 1, title: 'Packed template workflow', nodes: [], edges: [], triggers: [{ id: 'manual', kind: 'manual' }] };",
      'void workflow;',
    ].join('\n'),
  );
  input.run('node', ['flow-contracts.mjs'], input.consumerDirectory);
  input.run('bun', ['flow-contracts.mjs'], input.consumerDirectory);
  input.run(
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
      '--skipLibCheck',
      'flow-contracts.ts',
    ],
    input.consumerDirectory,
  );
}
