import type { ComponentDataBindingRegistry, EventBinding, UiNode } from '@ankhorage/contracts';

import type { ScienceSection } from '../types/sampling.js';
import literal from './literal.js';
import setState from './setState.js';
import stateRef from './stateRef.js';

/***
 * Create a camera scanner that fills one text entry of a form. It opens on request and closes after
 * a decoded code; the text input of the field stays available for manual entry.
 */
export default function createScannerSection(
  formId: string,
  field: string,
  label: string,
): ScienceSection {
  const id = `uwm-${formId}-${field}-scan`;
  const panelId = `${id}-panel`;
  const scannerId = `${id}-camera`;
  const closeId = `${id}-close`;
  const close = setState('scanner', literal(''));
  const scanned: readonly EventBinding[] = [
    setState(`forms.${formId}.${field}`, {
      capability: 'barcodeScanner.barcodeScanned',
      path: 'payload.data',
    }),
    close,
  ];
  const bindings: ComponentDataBindingRegistry = {
    [id]: {
      componentId: id,
      componentType: 'Button',
      events: { press: [setState('scanner', literal(id))] },
    },
    [panelId]: {
      componentId: panelId,
      componentType: 'View',
      props: {
        when: {
          value: {
            kind: 'lookup',
            source: stateRef('scanner'),
            cases: [{ key: id, value: literal(true) }],
            fallback: literal(false),
          },
        },
      },
    },
    [scannerId]: {
      componentId: scannerId,
      componentType: 'BarcodeScannerView',
      events: { barcodeScanned: scanned },
    },
    [closeId]: { componentId: closeId, componentType: 'Button', events: { press: [close] } },
  };
  return {
    nodes: [
      createButton(id, label),
      {
        id: panelId,
        type: 'View',
        props: { when: false, gap: 's' },
        children: [
          {
            id: scannerId,
            type: 'BarcodeScannerView',
            props: {
              permissionStatus: 'unknown',
              title: label,
              description: 'Point the camera at the QR code or barcode.',
            },
          },
          createButton(closeId, 'Close scanner'),
        ],
      },
    ],
    bindings,
  };
}

/*** Create one outlined scanner control. */
function createButton(id: string, label: string): UiNode {
  return { id, type: 'Button', props: { children: label, variant: 'outline' } };
}
