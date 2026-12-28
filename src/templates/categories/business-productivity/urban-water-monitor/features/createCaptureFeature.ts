import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  EventBinding,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';

import { DEMO_SITES } from '../constants/demoSites.js';
import { createBinding } from '../utils/createBinding.js';
import { createControl } from '../utils/createControl.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const LOCATIONS = DEMO_SITES.map(({ id, name, address }) => ({
  value: id,
  label: name,
  address,
}));

const DEFAULT_ADDRESS = LOCATIONS[0]?.address ?? '';

const TYPES = {
  observation: [
    { value: 'litter', label: 'Litter / Debris' },
    { value: 'colour', label: 'Water colour change' },
    { value: 'wildlife', label: 'Wildlife' },
  ],
  issue: [
    { value: 'overflow', label: 'Storm drain overflow' },
    { value: 'discharge', label: 'Suspected discharge' },
    { value: 'damage', label: 'Damaged infrastructure' },
  ],
  sample: [
    { value: 'grab', label: 'Surface grab sample' },
    { value: 'sediment', label: 'Sediment sample' },
    { value: 'composite', label: 'Composite sample' },
  ],
} as const;

const TRUST = {
  observation: 'Field observation — not a sensor or laboratory measurement.',
  issue: 'Field observation — a documented condition, not a confirmed pollution result.',
  sample: 'Sample — it becomes a laboratory result only after documented analysis.',
} as const;

const MODES = ['observation', 'issue', 'sample'] as const;
const MODE_LABELS = { observation: 'Observation', issue: 'Issue', sample: 'Sample' } as const;

/*** Build field capture, review and persisted report submission from app-owned form state. */
export function createCaptureFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const capture = createFormScreen();
  const review = createReviewScreen();
  const confirmed = createConfirmedScreen();
  return {
    screens: {
      'field-capture': capture.screen,
      'capture-review': review.screen,
      'capture-confirmed': confirmed.screen,
    },
    bindings: { ...capture.bindings, ...review.bindings, ...confirmed.bindings },
  };
}

/*** Read the selected capture mode. */
function captureMode(): BindingExpression {
  return readState('capture.mode', 'observation');
}

/*** Choose one literal per capture mode. */
function byMode(values: Readonly<Record<(typeof MODES)[number], string>>): BindingExpression {
  return createLookup(
    captureMode(),
    MODES.map((mode) => [mode, literal(values[mode])] as const),
    values.observation,
  );
}

/*** Resolve the selected type to its label; an empty selection resolves to an empty string. */
function typeLabel(): BindingExpression {
  return createLookup(
    readState('capture.type', ''),
    Object.values(TYPES)
      .flat()
      .map((type) => [type.value, literal(type.label)] as const),
    '',
  );
}

/*** Name the first missing requirement, or `ok`; samples also need identifying notes. */
function validation(): BindingExpression {
  const typeCheck = createLookup(typeLabel(), [['', literal('type')]], 'ok');
  return {
    kind: 'lookup',
    source: captureMode(),
    cases: [
      {
        key: 'sample',
        value: {
          kind: 'lookup',
          source: {
            kind: 'transform',
            value: readState('capture.notes', ''),
            transforms: ['trim'],
          },
          cases: [{ key: '', value: literal('sample-notes') }],
          fallback: typeCheck,
        },
      },
    ],
    fallback: typeCheck,
  };
}

/*** Resolve the selected location label or address. */
function locationField(field: 'label' | 'address'): BindingExpression {
  return createLookup(
    readState('capture.location', 'riverside-park'),
    LOCATIONS.map((location) => [location.value, literal(location[field])] as const),
    LOCATIONS[0]?.[field] ?? '',
  );
}

/*** Include the chosen location in a report only when the local privacy choice permits it. */
function reportLocation(): BindingExpression {
  return {
    kind: 'lookup',
    source: readState('privacy.shareLocation', true),
    cases: [{ key: false, value: literal('Location withheld') }],
    fallback: locationField('label'),
  };
}

/*** Reset a completed capture only when the reporter explicitly starts another report. */
function resetDraft(): readonly EventBinding[] {
  return [
    createSetStateAction('capture.type', literal('')),
    createSetStateAction('capture.notes', literal('')),
    createSetStateAction('capture.photos', literal([])),
    createSetStateAction('capture.evidence', literal([])),
    createSetStateAction('capture.reportId', literal('')),
    createSetStateAction('capture.evidenceLinks', literal({})),
    createSetStateAction('capture.evidenceLinkHistory', literal([])),
    createSetStateAction('capture.evidenceReconciliation', literal({})),
    createSetStateAction('capture.attempted', literal(false)),
  ];
}

/*** Read the confirmed report identifier; it is never inferred from local form content. */
function reportId(): BindingExpression {
  return readState('capture.reportId', '');
}

/*** Read private evidence references returned by the configured upload host. */
function uploadedEvidence(): BindingExpression {
  return readState('capture.evidence', []);
}

/*** Reference an aggregate evidence-link result retained by the Runtime event dispatcher. */
function evidenceLinkResult(slot = 'capture-evidence-links'): BindingExpression {
  return {
    capability: 'api.urban-water-monitor.media.create',
    result: slot,
  };
}

/*** Select only outcomes whose status has a safe, explicit retry meaning. */
function evidenceOutcomes(status: 'error' | 'unattempted' | 'unknown'): BindingExpression {
  return {
    kind: 'filter',
    source: readState('capture.evidenceLinks.outcomes', []),
    rules: [{ path: 'status', value: literal(status) }],
  };
}

/*** Build an ordered Media write for already private evidence and the confirmed report id. */
function createEvidenceLinkWrite(
  source: BindingExpression,
  result: string,
  itemPath = '',
): EventBinding {
  return {
    target: {
      source,
      result,
      item: {
        capability: 'api.urban-water-monitor.media.create',
        input: {
          body: {
            kind: 'object',
            fields: {
              subject_collection: literal('uwm_reports'),
              subject_id: reportId(),
              uri: { capability: 'runtime.repeat.item', path: `${itemPath}uri` },
              media_type: { capability: 'runtime.repeat.item', path: `${itemPath}media_type` },
              checksum: { capability: 'runtime.repeat.item', path: `${itemPath}checksum` },
              captured_at: {
                capability: 'runtime.repeat.item',
                path: `${itemPath}captured_at`,
              },
            },
          },
        },
      },
    },
  };
}

/*** Retain the latest outcome and append it to the immutable local attempt history. */
function retainEvidenceLinkResult(result: string): readonly EventBinding[] {
  const value = evidenceLinkResult(result);
  return [
    createSetStateAction('capture.evidenceLinks', value),
    {
      target: {
        capability: 'state.update',
        input: {
          path: literal('urbanWater.capture.evidenceLinkHistory'),
          update: {
            kind: 'object',
            fields: { kind: literal('append'), value },
          },
        },
      },
    },
  ];
}

/*** Repeat the actually selected photos as thumbnails. */
function photoThumbnails(id: string): UiNode {
  return {
    ...createNode('View', id, { direction: 'row', wrap: 'wrap', gap: 's' }, [
      createNode('Image', `${id}-photo`, {
        alt: 'Selected photo',
        fit: 'cover',
        width: 88,
        height: 112,
        radius: 's',
      }),
    ]),
    repeat: {
      source: readState('capture.photos', []),
      itemAlias: 'photo',
      keyPath: 'uri',
    },
  };
}

/*** Create the capture form. */
function createFormScreen() {
  const location = createControl({
    type: 'Select',
    id: 'capture-location',
    path: 'capture.location',
    initial: 'riverside-park',
    props: {
      label: 'Location (chosen, not GPS)',
      leadingIcon: { mediaId: 'uwm-icon-pin' },
      options: LOCATIONS.map(({ value, label }) => ({ value, label })),
    },
  });
  const restart = createPressAction({
    type: 'IconButton',
    id: 'capture-new',
    props: { iconName: 'add', label: 'Start a new report', variant: 'ghost' },
    actions: resetDraft(),
  });
  const clear = createPressAction({
    type: 'Button',
    id: 'capture-clear-photos',
    props: { children: 'Clear photos', variant: 'ghost', size: 's' },
    actions: [createSetStateAction('capture.photos', literal([]))],
  });
  const hasPhotos = createLookup(
    { kind: 'transform', value: readState('capture.photos', []), transforms: ['length'] },
    [[0, literal(false)]],
    true,
  );
  return {
    screen: createPage(
      {
        id: 'field-capture',
        title: 'Report / Capture',
        description:
          'A report saved through the configured internal data operation with explicit trust classes.',
      },
      [
        createHeader('field-capture', 'Report / Capture', restart.node),
        createNode('SegmentedControl', 'capture-modes', {
          value: 'observation',
          items: MODES.map((mode) => ({ value: mode, label: MODE_LABELS[mode] })),
        }),
        createNode('Text', 'capture-trust', { text: TRUST.observation, variant: 'caption' }),
        createNode('Grid', 'capture-layout', { minItemWidth: 300, gap: 'm' }, [
          createNode('View', 'capture-context', { gap: 's' }, [
            location.node,
            createNode('Text', 'capture-address', {
              text: DEFAULT_ADDRESS,
              variant: 'caption',
              emphasis: 'muted',
            }),
            createNode('Text', 'capture-photos-label', {
              text: 'Add Photos',
              weight: 'semiBold',
            }),
            createNode('View', 'capture-photo-row', { direction: 'row', wrap: 'wrap', gap: 's' }, [
              photoThumbnails('capture-photos'),
              createNode(
                'View',
                'capture-add-tile',
                {
                  width: 88,
                  height: 112,
                  align: 'center',
                  justify: 'center',
                  borderWidth: 1,
                  radius: 's',
                },
                [
                  createNode('Uploader', 'capture-add-photo', {
                    type: 'image',
                    accept: 'image/*',
                    presentation: 'button',
                    actionLabel: '+ Add',
                    maxSizeBytes: 10_000_000,
                  }),
                ],
              ),
            ]),
            createNode('View', 'capture-clear-row', { when: false, align: 'flex-start' }, [
              clear.node,
            ]),
          ]),
          createNode('View', 'capture-fields', { gap: 's' }, [
            createNode('Select', 'capture-type', {
              label: 'Observation Type',
              placeholder: 'Select a type',
              value: '',
              options: TYPES.observation,
            }),
            createNode('Text', 'capture-notes-label', {
              text: 'Details (optional)',
              weight: 'semiBold',
            }),
            createNode('TextInput', 'capture-notes', {
              value: '',
              multiline: true,
              placeholder: 'Add additional details...',
            }),
            createNode('View', 'capture-error', { when: false }, [
              createNode('Text', 'capture-error-text', { text: '', color: 'danger' }),
            ]),
          ]),
        ]),
        createNode('Button', 'capture-review', {
          children: 'Submit Observation',
          variant: 'solid',
          size: 'l',
        }),
      ],
    ),
    bindings: {
      ...createBinding('capture-modes', 'SegmentedControl', {
        props: { value: captureMode() },
        events: {
          valueChange: [
            createSetStateAction('capture.mode', {
              capability: 'segmentedControl.valueChange',
              path: 'payload.value',
            }),
            // A type chosen for another mode must not survive the switch.
            createSetStateAction('capture.type', literal('')),
          ],
        },
      }),
      ...location.bindings,
      ...createBinding('capture-location', 'Select', {
        props: { value: readState('capture.location', 'riverside-park') },
        events: {
          valueChange: [
            createSetStateAction('capture.location', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
            createSetStateAction('uwmContext.locationId', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
          ],
        },
      }),
      ...createBinding('capture-type', 'Select', {
        props: {
          value: readState('capture.type', ''),
          label: byMode({
            observation: 'Observation Type',
            issue: 'Issue Type',
            sample: 'Sample Type',
          }),
          options: createLookup(
            captureMode(),
            MODES.map((mode) => [mode, literal(TYPES[mode])] as const),
            TYPES.observation,
          ),
        },
        events: {
          valueChange: [
            createSetStateAction('capture.type', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
          ],
        },
      }),
      ...restart.bindings,
      ...clear.bindings,
      ...createBinding('capture-review', 'Button', {
        props: {
          children: byMode({
            observation: 'Submit Observation',
            issue: 'Submit Issue',
            sample: 'Submit Sample',
          }),
        },
        events: {
          press: [
            createSetStateAction('capture.attempted', literal(true)),
            {
              ...createNavigateAction('/capture/review'),
              when: { source: validation(), operator: 'eq', value: literal('ok') },
            },
          ],
        },
      }),
      ...createBinding('capture-trust', 'Text', { props: { text: byMode(TRUST) } }),
      ...createBinding('capture-address', 'Text', { props: { text: locationField('address') } }),
      ...createBinding('capture-add-photo', 'Uploader', {
        events: {
          uploadRequest: [
            {
              target: {
                capability: 'state.update',
                input: {
                  path: literal('urbanWater.capture.photos'),
                  update: {
                    kind: 'object',
                    fields: {
                      kind: literal('append'),
                      value: { capability: 'uploader.uploadRequest', path: 'payload.asset' },
                    },
                  },
                },
              },
            },
            {
              target: {
                capability: 'api.urban-water-monitor.projects.uwm.files.upload',
                result: 'capture-evidence',
                input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
              },
            },
            {
              target: {
                capability: 'state.update',
                input: {
                  path: literal('urbanWater.capture.evidence'),
                  update: {
                    kind: 'object',
                    fields: {
                      kind: literal('append'),
                      value: {
                        kind: 'object',
                        fields: {
                          uri: {
                            capability: 'api.urban-water-monitor.projects.uwm.files.upload',
                            result: 'capture-evidence',
                            path: 'data.uri',
                          },
                          media_type: {
                            capability: 'api.urban-water-monitor.projects.uwm.files.upload',
                            result: 'capture-evidence',
                            path: 'data.media_type',
                          },
                          checksum: {
                            capability: 'api.urban-water-monitor.projects.uwm.files.upload',
                            result: 'capture-evidence',
                            path: 'data.checksum',
                          },
                          captured_at: {
                            capability: 'uploader.uploadRequest',
                            path: 'payload.asset.createdAt',
                          },
                        },
                      },
                    },
                  },
                },
              },
              when: {
                source: {
                  capability: 'api.urban-water-monitor.projects.uwm.files.upload',
                  result: 'capture-evidence',
                  path: 'data.uri',
                },
                operator: 'exists',
              },
            },
          ],
        },
      }),
      ...createBinding('capture-photos-photo', 'Image', {
        props: { source: { capability: 'context.photo' } },
      }),
      ...createBinding('capture-clear-row', 'View', { props: { when: hasPhotos } }),
      ...createBinding('capture-notes', 'TextInput', {
        props: { value: readState('capture.notes', '') },
        events: {
          changeText: [
            createSetStateAction('capture.notes', {
              capability: 'textInput.changeText',
              path: 'payload.value',
            }),
          ],
        },
      }),
      ...createBinding('capture-error', 'View', {
        props: {
          when: createLookup(
            readState('capture.attempted', false),
            [[true, createLookup(validation(), [['ok', literal(false)]], true)]],
            false,
          ),
        },
      }),
      ...createBinding('capture-error-text', 'Text', {
        props: {
          text: createLookup(
            validation(),
            [
              ['type', literal('Choose a type before submitting.')],
              ['sample-notes', literal('Add details that identify the sample before submitting.')],
            ],
            '',
          ),
        },
      }),
    } satisfies ComponentDataBindingRegistry,
  };
}

/*** Create the review step over the entered draft. */
function createReviewScreen() {
  const header = createDetailHeader('capture-review', 'Review report', '/capture');
  const ready = createLookup(validation(), [['ok', literal(true)]], false);
  const confirm = createPressAction({
    type: 'Button',
    id: 'capture-confirm',
    props: { children: 'Save report', variant: 'solid', size: 'l' },
    actions: [
      {
        when: {
          source: {
            kind: 'lookup',
            source: validation(),
            cases: [{ key: 'ok', value: reportId() }],
            fallback: literal('already-invalid'),
          },
          operator: 'eq',
          value: literal(''),
        },
        target: {
          capability: 'api.urban-water-monitor.report.create',
          input: {
            body: {
              kind: 'object',
              fields: {
                title: {
                  kind: 'string',
                  parts: [literal('Field capture: '), typeLabel()],
                },
                body: {
                  kind: 'string',
                  parts: [
                    literal('Location: '),
                    reportLocation(),
                    literal('\nMode: '),
                    byMode(MODE_LABELS),
                    literal('\nDetails: '),
                    readState('capture.notes', ''),
                    literal('\nTrust class: '),
                    byMode(TRUST),
                  ],
                },
                status: literal('draft'),
                audience_role: literal('citizen_scientist'),
              },
            },
          },
          result: 'capture-report',
        },
      },
      {
        target: {
          capability: 'state.set',
          input: {
            path: literal('urbanWater.capture.reportId'),
            value: {
              capability: 'api.urban-water-monitor.report.create',
              result: 'capture-report',
              path: 'id',
            },
          },
        },
        when: {
          source: {
            capability: 'api.urban-water-monitor.report.create',
            result: 'capture-report',
            path: 'id',
          },
          operator: 'exists',
        },
      },
      {
        ...createEvidenceLinkWrite(uploadedEvidence(), 'capture-evidence-links'),
        when: { source: reportId(), operator: 'neq' as const, value: literal('') },
      },
      ...retainEvidenceLinkResult('capture-evidence-links').map((action) => ({
        ...action,
        when: { source: evidenceLinkResult(), operator: 'exists' as const },
      })),
      {
        ...createNavigateAction('/capture/confirmed'),
        when: { source: reportId(), operator: 'neq' as const, value: literal('') },
      },
    ],
  });
  return {
    screen: createPage(
      { id: 'capture-review', title: 'Review report', description: 'Check before saving.' },
      [
        header.node,
        createNode('View', 'capture-review-ready', { when: false, gap: 's' }, [
          createNode('DescriptionList', 'capture-review-facts', { dividers: true, items: [] }),
          photoThumbnails('capture-review-photos'),
          createNode('Text', 'capture-review-copy', {
            text: 'Saving creates one draft report, then links every privately stored evidence file to its confirmed report id.',
            variant: 'bodySmall',
          }),
          confirm.node,
          createNode('Text', 'capture-review-failure', { text: '', color: 'danger' }),
        ]),
        createNode('View', 'capture-review-empty', { when: true }, [
          createNode('EmptyState', 'capture-review-missing', {
            title: 'Nothing to review',
            description: 'Go back and complete the required fields.',
          }),
        ]),
      ],
    ),
    bindings: {
      ...header.bindings,
      ...confirm.bindings,
      ...createBinding('capture-review-ready', 'View', { props: { when: ready } }),
      ...createBinding('capture-review-empty', 'View', {
        props: { when: createLookup(validation(), [['ok', literal(false)]], true) },
      }),
      ...createBinding('capture-review-facts', 'DescriptionList', {
        props: {
          items: {
            kind: 'array',
            items: (
              [
                ['mode', 'Mode', byMode(MODE_LABELS)],
                ['type', 'Type', typeLabel()],
                ['location', 'Location', locationField('label')],
                ['notes', 'Details', readState('capture.notes', '')],
                ['trust', 'Trust class', byMode(TRUST)],
              ] as const
            ).map(([id, label, value]) => ({
              kind: 'object',
              fields: { id: literal(id), label: literal(label), value },
            })),
          },
        },
      }),
      ...createBinding('capture-review-photos-photo', 'Image', {
        props: { source: { capability: 'context.photo' } },
      }),
      ...createBinding('capture-review-failure', 'Text', {
        props: {
          text: {
            kind: 'fallback',
            value: { capability: 'runtime.eventOperation', path: 'errorMessage' },
            fallback: literal(''),
          },
        },
      }),
    } satisfies ComponentDataBindingRegistry,
  };
}

/*** Create the truthful persistence confirmation. */
function createConfirmedScreen() {
  const home = createPressAction({
    type: 'Button',
    id: 'capture-confirmed-home',
    props: { children: 'Return to dashboard', variant: 'solid', size: 'l' },
    actions: [createNavigateAction('/')],
  });
  const reports = createPressAction({
    type: 'Button',
    id: 'capture-confirmed-reports',
    props: { children: 'View my reports', variant: 'soft', size: 'l' },
    actions: [createNavigateAction('/profile/reports')],
  });
  const reconcile = createPressAction({
    type: 'Button',
    id: 'capture-confirmed-reconcile',
    props: { children: 'Reconcile unconfirmed evidence', variant: 'outline', size: 'l' },
    actions: [
      {
        target: {
          capability: 'api.urban-water-monitor.media.list',
          result: 'capture-evidence-reconciliation',
          input: {
            'filter[subject_collection]': literal('uwm_reports'),
            'filter[subject_id]': reportId(),
          },
        },
        when: { source: reportId(), operator: 'neq', value: literal('') },
      },
      {
        target: {
          capability: 'state.set',
          input: {
            path: literal('urbanWater.capture.evidenceReconciliation'),
            value: {
              capability: 'api.urban-water-monitor.media.list',
              result: 'capture-evidence-reconciliation',
            },
          },
        },
        when: {
          source: {
            capability: 'api.urban-water-monitor.media.list',
            result: 'capture-evidence-reconciliation',
          },
          operator: 'exists',
        },
      },
    ],
  });
  const retry = (id: string, status: 'error' | 'unattempted') =>
    createPressAction({
      type: 'Button',
      id,
      props: {
        children:
          status === 'error' ? 'Retry failed evidence links' : 'Retry unattempted evidence links',
        variant: 'outline',
        size: 'l',
      },
      actions: [
        createEvidenceLinkWrite(
          evidenceOutcomes(status),
          `capture-evidence-retry-${status}`,
          'item.',
        ),
        ...retainEvidenceLinkResult(`capture-evidence-retry-${status}`).map((action) => ({
          ...action,
          when: {
            source: evidenceLinkResult(`capture-evidence-retry-${status}`),
            operator: 'exists' as const,
          },
        })),
      ],
    });
  const retryFailed = retry('capture-confirmed-retry-failed', 'error');
  const retryUnattempted = retry('capture-confirmed-retry-unattempted', 'unattempted');
  return {
    screen: createPage(
      {
        id: 'capture-confirmed',
        title: 'Report saved',
        description:
          'The configured report service accepted a draft. No laboratory result was created.',
      },
      [
        createNode('Card', 'capture-confirmed-card', {
          title: 'Draft report saved',
          description:
            'The service accepted this draft report. Private evidence is linked only when each Media write is confirmed; no laboratory result was created.',
          tone: 'subtle',
        }),
        createNode('Text', 'capture-confirmed-evidence-status', { text: '', variant: 'bodySmall' }),
        reconcile.node,
        retryFailed.node,
        retryUnattempted.node,
        reports.node,
        home.node,
      ],
    ),
    bindings: {
      ...home.bindings,
      ...reports.bindings,
      ...reconcile.bindings,
      ...retryFailed.bindings,
      ...retryUnattempted.bindings,
      ...createBinding('capture-confirmed-evidence-status', 'Text', {
        props: {
          text: {
            kind: 'lookup',
            source: readState('capture.evidenceLinks.status', 'empty'),
            cases: [
              { key: 'success', value: literal('Every selected evidence link was confirmed.') },
              { key: 'empty', value: literal('No privately stored evidence was selected.') },
              {
                key: 'partial',
                value: literal(
                  'Some evidence links were confirmed. Retry only the listed failures.',
                ),
              },
              {
                key: 'error',
                value: literal(
                  'No evidence link was confirmed. Retry failed or unattempted links.',
                ),
              },
            ],
            fallback: literal(
              'An evidence-link result is unconfirmed. Reconcile it before deciding whether another write is safe.',
            ),
          },
        },
      }),
    },
  };
}
