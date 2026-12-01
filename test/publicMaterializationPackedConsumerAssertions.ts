import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect } from 'bun:test';

/*** Assert that the packed public materialization API emits an independent template revision. */
export function assertPublicMaterializationApiIsConsumable(input: {
  readonly consumerDirectory: string;
  readonly run: (command: string, arguments_: readonly string[], cwd: string) => string;
}): void {
  writeFileSync(
    join(input.consumerDirectory, 'materialize-revision.mjs'),
    [
      "import { materializeTemplateRevision, resolveTemplate } from '@ankhorage/templates';",
      "const template = { category: 'books_reading', slug: 'reader' };",
      'const manifest = resolveTemplate(template.category, template.slug).createAppManifest();',
      "manifest.metadata.name = 'Packed Revision';",
      "await materializeTemplateRevision({ cwd: process.cwd(), projectSlug: 'packed-revision', template, manifest });",
    ].join('\n'),
  );
  input.run('bun', ['materialize-revision.mjs'], input.consumerDirectory);

  const generatedCover = join(
    input.consumerDirectory,
    'packed-revision',
    'assets/images/the-jungle-book.png',
  );
  expect(statSync(generatedCover).size).toBeGreaterThan(0);
  expect(
    JSON.parse(
      readFileSync(join(input.consumerDirectory, 'packed-revision', 'ankh.config.json'), 'utf8'),
    ),
  ).toMatchObject({ metadata: { name: 'Packed Revision' } });
}
