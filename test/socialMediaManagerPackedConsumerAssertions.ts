import { expect } from 'bun:test';

/*** Assert that the packed consumer exposes Social Media Manager's portable workflow manifest. */
export function assertSocialMediaManagerWorkflowIsExposed(input: {
  readonly consumerDirectory: string;
  readonly run: (command: string, arguments_: readonly string[], cwd: string) => string;
}): void {
  const inspected = JSON.parse(
    input.run(
      'bun',
      [
        'node_modules/@ankhorage/templates/dist/cli/standalone.js',
        'inspect',
        'social_community/social-media-manager',
      ],
      input.consumerDirectory,
    ),
  ) as { readonly manifest: unknown };
  const serializedManifest = JSON.stringify(inspected.manifest);
  expect(serializedManifest).toContain('FlowCanvas unavailable');
  expect(serializedManifest).toContain('projects.social.drafts.create');
  expect(serializedManifest).toContain('schedule-confirm');
  expect(serializedManifest).toContain('state.set');
  expect(serializedManifest).toContain('composer-publish-now');
}
