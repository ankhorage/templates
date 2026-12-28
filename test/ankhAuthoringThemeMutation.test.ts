import { expect, test } from 'bun:test';

import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import {
  applyManifestThemeMutation,
  createAnkhAuthoringConfiguration,
  createManifestThemeMutationInput,
} from '../src/authoring';
import { resolveTemplate } from '../src/index.js';
import type { AnkhAuthoringThemeMutationRequest } from '../src/types/manifest-authoring.js';

import { ordinaryInvocation } from './fixtures/ordinaryInvocation.js';

const CAPABILITY = 'host.theme.mutate';
const CONTEXT = {
  input: {
    projectId: { kind: 'literal', value: 'project-1' },
    themeId: { kind: 'literal', value: 'host-override' },
  },
} as const;

const manifest = resolveTemplate('food_drink', 'nutriflow').createAppManifest();
const { themeId } = manifest.metadata;
const [baseTheme] = Object.values(manifest.themes);
if (baseTheme === undefined) throw new Error('Fixture theme is missing.');
const theme = {
  ...baseTheme,
  tokens: {
    radii: { medium: 8 },
    shadows: { raised: 4 },
    spacing: { medium: 16 },
    typography: { sizes: { body: 16 } },
  },
};
const editableManifest = { ...manifest, themes: { [themeId]: theme } };

function configure(
  options: Partial<Parameters<typeof createAnkhAuthoringConfiguration>[0]> = {
    mutationCapabilities: { theme: CAPABILITY },
    mutationContext: CONTEXT,
  },
) {
  return createAnkhAuthoringConfiguration({
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
    ...options,
  });
}

function themeEvents(authored: ReturnType<typeof configure>): readonly EventBinding[] {
  return Object.values(authored.dataBindings)
    .flatMap((binding) => Object.values(binding.events ?? {}).flat())
    .filter(({ target }) => ordinaryInvocation(target)?.capability === CAPABILITY);
}

/*** Resolve the literal expressions of an emitted request; control payloads become the given value. */
function resolve(expression: BindingExpression, payload: unknown): unknown {
  if ('capability' in expression) return payload;
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') return expression.items.map((item) => resolve(item, payload));
  if (expression.kind === 'transform') return resolve(expression.value, payload);
  throw new Error(`Unexpected expression kind "${expression.kind}".`);
}

function request(componentId: string, payload?: unknown): Record<string, unknown> {
  const [event] = Object.entries(configure().dataBindings)
    .filter(([id]) => id === componentId)
    .flatMap(([, binding]) => Object.values(binding.events ?? {}).flat());
  if (event === undefined) throw new Error(`No mutation event for "${componentId}".`);
  return Object.fromEntries(
    Object.entries(ordinaryInvocation(event.target)?.input ?? {}).map(([key, value]) => [
      key,
      resolve(value, payload),
    ]),
  );
}

test.each([
  ['ankh-theme-config/name:control', [], ['name'], 'Renamed'],
  ['ankh-authoring-theme-light/primaryColor:control', ['light'], ['primaryColor'], '#112233'],
  ['ankh-authoring-theme-dark/primaryColor:control', ['dark'], ['primaryColor'], '#445566'],
  [
    'ankh-authoring-theme-tokens-typography/sizes/body:control',
    ['tokens', 'typography'],
    ['sizes', 'body'],
    18,
  ],
  ['ankh-authoring-theme-tokens-spacing/medium:control', ['tokens', 'spacing'], ['medium'], 20],
  ['ankh-authoring-theme-tokens-radii/medium:control', ['tokens', 'radii'], ['medium'], 12],
  ['ankh-authoring-theme-tokens-shadows/raised:control', ['tokens', 'shadows'], ['raised'], 6],
] as const)(
  'emits an applicable ThemeConfig request from %s',
  (componentId, pathPrefix, path, value) => {
    const emitted = request(componentId, value);

    expect(emitted).toEqual({
      kind: 'set',
      path: [...path],
      pathPrefix: [...pathPrefix],
      projectId: 'project-1',
      themeId,
      value,
    });
    const input = createManifestThemeMutationInput(
      emitted as unknown as AnkhAuthoringThemeMutationRequest,
    );
    expect(input).toEqual({
      mutation: { kind: 'set', path: [...pathPrefix, ...path], value },
      themeId,
    });
    expect(applyManifestThemeMutation(editableManifest, input).status).toBe('updated');
  },
);

test('carries context and a path prefix on every theme mutation event', () => {
  const events = themeEvents(configure());

  expect(events.length).toBeGreaterThan(0);
  for (const { target } of events) {
    expect(ordinaryInvocation(target)?.input?.projectId).toEqual(CONTEXT.input.projectId);
    expect(ordinaryInvocation(target)?.input?.themeId).toEqual({ kind: 'literal', value: themeId });
    expect(ordinaryInvocation(target)?.input?.pathPrefix).toBeDefined();
  }
});

test('keeps theme identity, recipes and absent optional sections non-editable', () => {
  const authored = configure();
  const paths = themeEvents(authored).map(({ target }) =>
    JSON.stringify(ordinaryInvocation(target)?.input?.path),
  );

  expect(paths.filter((path) => /"value":\["(id|recipes)"/.test(path))).toEqual([]);
  const { tokens: _tokens, ...themeWithoutTokens } = theme;
  const sparse = configure({
    mutationCapabilities: { theme: CAPABILITY },
    mutationContext: CONTEXT,
    theme: themeWithoutTokens,
  });
  expect(Object.keys(sparse.screens)).toEqual(['theme', 'theme-colors']);
});

test.each([
  {},
  { mutationCapabilities: { theme: CAPABILITY } },
  { mutationContext: CONTEXT },
] as const)('stays read-only without both theme capability and host context', (options) => {
  expect(themeEvents(configure(options))).toEqual([]);
});
