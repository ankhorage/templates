import type { BindingExpression } from '@ankhorage/contracts';

import type { RecordSection, ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import createOperationError from './createOperationError.js';
import createPreparedLink from './createPreparedLink.js';
import { createPressAction } from './createPressAction.js';
import { createSetStateAction } from './createSetStateAction.js';
import { literal } from './literal.js';
import { readState } from './readState.js';

const DOWNLOAD = 'api.urban-water-monitor.projects.uwm.files.download';

/***
 * List preserved files with their license and checksum. The host signs a short-lived address for a
 * file only when the caller may see a record that references it.
 */
export default function createFileDownloads(sections: readonly RecordSection[]): ScreenPart {
  const lists = sections.map(createFileList);
  const link = createPreparedLink({
    id: 'data-download-link',
    href: { capability: DOWNLOAD, result: 'dataExchange.download', path: 'data.url' },
    label: readState('dataExchange.downloadName', ''),
  });
  const failure = createOperationError('data-download-failure');

  return {
    nodes: [
      createNode('Heading', 'data-downloads-title', { text: 'Files', level: 2 }),
      createNode('Text', 'data-downloads-note', {
        text: 'Files are downloaded unchanged. A prepared link expires after a few minutes.',
        variant: 'bodySmall',
      }),
      ...lists.flatMap(({ nodes }) => nodes),
      ...link.nodes,
      ...failure.nodes,
    ],
    dataBindings: Object.assign(
      {},
      ...lists.map(({ dataBindings }) => dataBindings),
      link.dataBindings,
      failure.dataBindings,
    ),
  };
}

/*** Repeat the files of one record list, each with its own prepare action. */
function createFileList(section: RecordSection, index: number): ScreenPart {
  const id = index === 0 ? 'data-downloads' : 'data-published-downloads';
  const alias = `${id}-item`;
  const item = `context.${alias}` as const;
  const field = (path: string): BindingExpression => ({ capability: item, path });
  const prepare = createPressAction({
    type: 'Button',
    id: `${id}-prepare`,
    props: { children: 'Prepare download', variant: 'outline', size: 's' },
    actions: [
      createSetStateAction('dataExchange.downloadName', field('file_name')),
      {
        target: {
          capability: DOWNLOAD,
          input: { uri: field('uri') },
          result: 'dataExchange.download',
        },
      },
    ],
  });

  return {
    nodes: [
      {
        ...createNode('View', id, { gap: 's' }, [
          createNode('Text', `${id}-details`, { text: '', variant: 'bodySmall' }),
          prepare.node,
        ]),
        repeat: {
          source: { ...section.loader, path: 'data' },
          itemAlias: alias,
          keyPath: 'id',
          empty: [createNode('Text', `${id}-empty`, { text: 'No file to download.' })],
        },
      },
    ],
    dataBindings: {
      ...prepare.bindings,
      ...createBinding(`${id}-details`, 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              field('file_name'),
              literal(' · version '),
              field('version'),
              literal(' · '),
              field('representation'),
              literal(' · provider '),
              field('provider'),
              literal(' · license '),
              field('license'),
              literal(' · checksum '),
              field('checksum'),
            ],
          },
        },
      }),
    },
  };
}
