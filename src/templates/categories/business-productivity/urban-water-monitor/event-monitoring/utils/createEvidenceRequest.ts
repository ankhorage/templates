import type { UwmSection } from '../types/forms.js';
import { UWM_EVENT_OPERATIONS } from '../constants/eventMonitoring.js';
import createActionButton from './createActionButton.js';
import createDraftFields from './createDraftFields.js';
import idOrNone from './idOrNone.js';
import readDraft from './readDraft.js';
import unlessFilled from './unlessFilled.js';

/***
 * Create the stated context window and the action that asks the host to assess the selected event.
 * The window is a study choice with a basis, never a default.
 */
export default function createEvidenceRequest(prefix: string, result: string): UwmSection {
  const fields = createDraftFields([
    {
      id: `${prefix}-before`,
      draft: 'windowBefore',
      placeholder: 'Minutes before the event',
    },
    { id: `${prefix}-after`, draft: 'windowAfter', placeholder: 'Minutes after the event' },
    { id: `${prefix}-basis`, draft: 'windowBasis', placeholder: 'Basis of this context window' },
  ]);
  const run = createActionButton(
    {
      id: `${prefix}-run`,
      label: 'Assess evidence',
      disabled: unlessFilled(['eventId', 'windowBefore', 'windowAfter', 'windowBasis']),
    },
    [
      {
        target: {
          capability: UWM_EVENT_OPERATIONS.assessEvidence,
          input: {
            body: {
              kind: 'object',
              fields: {
                eventId: idOrNone(readDraft('eventId')),
                window: {
                  kind: 'object',
                  fields: {
                    minutesBefore: {
                      kind: 'transform',
                      value: readDraft('windowBefore'),
                      transforms: ['number'],
                    },
                    minutesAfter: {
                      kind: 'transform',
                      value: readDraft('windowAfter'),
                      transforms: ['number'],
                    },
                    basis: readDraft('windowBasis'),
                  },
                },
              },
            },
          },
          result,
        },
      },
    ],
  );
  return {
    nodes: [...fields.nodes, ...run.nodes],
    dataBindings: { ...fields.dataBindings, ...run.dataBindings },
  };
}
