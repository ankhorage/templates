import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenRegistry,
} from '@ankhorage/contracts';

import { createBinding } from '../utils/createBinding.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { literal } from '../utils/literal.js';

const CONTEXT = 'api.urban-water-monitor.projects.uwm.context.read';
const RESULT = 'uwmMonitoring.context';
const source = (path: string): BindingExpression => ({ capability: CONTEXT, result: RESULT, path });

/*** Present only the monitoring scope and roles returned by the authenticated host. */
export function createMonitoringContextFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly {
    name: string;
    path: string;
    expoRouterPath?: string;
    screenId: string;
  }[];
} {
  const continueAction = createPressAction({
    type: 'Button',
    id: 'monitoring-context-continue',
    props: { children: 'Continue to monitoring', variant: 'solid' },
    actions: [createNavigateAction('/')],
  });
  const fields = [
    ['project', 'Project ID', 'data.projectId'],
    ['environment', 'Environment ID', 'data.environmentId'],
  ] as const;
  const details = fields.flatMap(([id, label]) => [
    createNode('Text', `monitoring-context-${id}-label`, { text: label, variant: 'caption' }),
    createNode('Text', `monitoring-context-${id}`, { text: 'Loading…' }),
  ]);
  const roles: BindingExpression = {
    kind: 'fallback',
    value: source('data.roles'),
    fallback: literal([]),
  };
  const contextCard = (prefix: string) =>
    createNode('Card', `${prefix}-context-card`, { tone: 'subtle' }, [
      ...details.map((node) => ({
        ...node,
        id: node.id.replace('monitoring-context-', `${prefix}-`),
      })),
      createNode('Text', `${prefix}-roles-label`, { text: 'Authorized roles', variant: 'caption' }),
      {
        ...createNode('Text', `${prefix}-role`, { text: '' }),
        repeat: { source: roles, itemAlias: 'role' },
      },
      createNode('View', `${prefix}-roles-empty`, { when: true }, [
        createNode('Text', `${prefix}-roles-empty-label`, {
          text: 'No authorized roles returned.',
        }),
      ]),
    ]);
  const loaders = [{ capability: CONTEXT, result: RESULT }] as const;
  return {
    screens: {
      'monitoring-context': {
        ...createPage(
          {
            id: 'monitoring-context',
            title: 'Monitoring context',
            description: 'Authenticated project access.',
          },
          [
            createNode('Heading', 'monitoring-context-title', {
              text: 'Monitoring context',
              level: 1,
              size: 'h3',
            }),
            createNode('Text', 'monitoring-context-intro', {
              text: 'Your organisation provides this project access.',
            }),
            contextCard('onboarding'),
            continueAction.node,
          ],
        ),
        dataLoaders: loaders,
      },
      'project-access': {
        ...createPage(
          {
            id: 'project-access',
            title: 'Project access',
            description: 'Authenticated project and role context.',
          },
          [
            createNode('Heading', 'project-access-title', {
              text: 'Project access',
              level: 1,
              size: 'h3',
            }),
            contextCard('project-access'),
            createNode('Text', 'project-access-note', {
              text: 'Access changes are managed by your organisation.',
            }),
          ],
        ),
        dataLoaders: loaders,
      },
    },
    bindings: {
      ...continueAction.bindings,
      ...Object.assign(
        {},
        ...['onboarding', 'project-access'].map((prefix) => ({
          ...Object.fromEntries(
            fields.map(([id, , path]) => [
              `${prefix}-${id}`,
              {
                componentId: `${prefix}-${id}`,
                componentType: 'Text',
                props: {
                  text: {
                    value: source(path),
                    loading: { state: 'loading', value: literal('Loading…') },
                    empty: { state: 'empty', value: literal('Unavailable') },
                    error: { state: 'error', value: literal('Context could not be loaded.') },
                  },
                },
              },
            ]),
          ),
          ...createBinding(`${prefix}-role`, 'Text', {
            props: { text: { capability: 'context.role' } },
          }),
          ...createBinding(`${prefix}-roles-empty`, 'View', {
            props: {
              when: {
                kind: 'lookup',
                source: { kind: 'transform', value: roles, transforms: ['length'] },
                cases: [{ key: 0, value: literal(true) }],
                fallback: literal(false),
              },
            },
          }),
        })),
      ),
    },
    routes: [
      { name: 'monitoring-context', path: '/monitoring-context', screenId: 'monitoring-context' },
      {
        name: 'project-access',
        path: '/profile/project-access',
        expoRouterPath: 'profile/project-access',
        screenId: 'project-access',
      },
    ],
  };
}
