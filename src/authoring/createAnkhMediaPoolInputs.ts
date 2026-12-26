import type { AppManifest, BindingExpression, MediaAsset } from '@ankhorage/contracts';
import { withOwnProperty } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';

import { ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE } from '../constants/ankhAuthoringDraft.js';
import type {
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputFragment,
  AnkhAuthoringMediaDraftContext,
} from '../types/ankh-authoring-inputs.js';
import type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
} from '../types/ankh-authoring.js';

import { collectMediaAssetUsages } from './collectMediaAssetUsages.js';
import { combineAnkhAuthoringInputs } from './combineAnkhAuthoringInputs.js';
import { createAnkhAuthoringActionControl } from './createAnkhAuthoringActionControl.js';
import { createAnkhAuthoringFeedback } from './createAnkhAuthoringFeedback.js';
import { listMediaAssets } from './listMediaAssets.js';
import { toStructureValue } from './toStructureValue.js';

interface MediaPoolInput {
  readonly mediaDraft?: AnkhAuthoringMediaDraftContext;
  readonly mediaManifest?: AppManifest;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
}

/***
 * Compose URL registration, device import, stored-asset replacement and unused-entry removal
 * controls. Without supplied authority and context no control is rendered, so the media pool stays
 * read-only.
 */
export function createAnkhMediaPoolInputs(input: MediaPoolInput): AnkhAuthoringInputFragment {
  const { mediaManifest: manifest } = input;
  if (manifest === undefined) return { bindings: {}, inputs: [], nodes: [] };
  const assets = listMediaAssets(manifest);
  const stored = assets.filter((asset) => asset.source.kind === 'storage');
  const unused = assets.filter((asset) => collectMediaAssetUsages(manifest, asset.id).length === 0);
  return withFeedback(
    combineAnkhAuthoringInputs([
      registerInput(input),
      importInput(input),
      ...stored.map((asset) => replaceInput(input, asset)),
      ...unused.map((asset) => removeInput(input, asset.id, asset.name)),
    ]),
  );
}

/*** Lead the rendered controls with failure feedback; a read-only pool has nothing to report. */
function withFeedback(fragment: AnkhAuthoringInputFragment): AnkhAuthoringInputFragment {
  if (fragment.nodes.length === 0) return fragment;
  const feedback = createAnkhAuthoringFeedback('ankh-media-feedback');
  return {
    ...fragment,
    bindings: withOwnProperty(fragment.bindings, feedback.node.id, feedback.binding),
    nodes: [feedback.node, ...fragment.nodes],
  };
}

/*** Edit the host draft through generic ZORA controls and submit it as one registration request. */
function registerInput(input: MediaPoolInput): AnkhAuthoringInputFragment {
  const identity = { operation: 'mediaUrlRegister' } as const;
  const capability = input.mutationCapabilities?.mediaUrlRegister;
  const { mediaDraft: draft, mutationContext: context } = input;
  if (capability === undefined || context === undefined) return missingAuthority(identity);
  if (draft === undefined) return unavailable(identity, 'The host has not supplied a media draft.');
  const projection = projectStructure({
    idPrefix: 'ankh-media-draft',
    mode: 'edit',
    mutationCapability: draft.capability,
    mutationContext: {
      ...context.input,
      draftPath: { kind: 'literal', value: [...draft.statePath] },
    },
    presentation: { '': { label: 'Register media URL' } },
    statePath: draft.statePath,
    structure: ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE,
    value: toStructureValue(draft.value),
  });
  if (!projection.ok) {
    return unavailable(identity, projection.diagnostics.map(({ message }) => message).join(' '));
  }
  const field = (name: string): BindingExpression => ({
    kind: 'state',
    path: { kind: 'literal', value: [...draft.statePath, name] },
  });
  const submit = createAnkhAuthoringActionControl({
    capability,
    id: 'ankh-media-register',
    input: { ...context.input, kind: field('kind'), name: field('name'), url: field('url') },
    label: 'Register media URL',
  });
  return {
    bindings: withOwnProperty(projection.bindings, submit.node.id, submit.binding),
    inputs: [{ ...identity, availability: 'available' }],
    nodes: [projection.node, submit.node],
  };
}

/***
 * Request one device import. Picking, reading and storing the file stay with the host, which also
 * derives the new asset's name and kind from the selection.
 */
function importInput(input: MediaPoolInput): AnkhAuthoringInputFragment {
  const identity = { operation: 'mediaImport' } as const;
  const capability = input.mutationCapabilities?.mediaImport;
  const context = input.mutationContext;
  if (capability === undefined || context === undefined) return missingAuthority(identity);
  const control = createAnkhAuthoringActionControl({
    capability,
    id: 'ankh-media-import',
    input: context.input,
    label: 'Import from device',
  });
  return {
    bindings: withOwnProperty({}, control.node.id, control.binding),
    inputs: [{ ...identity, availability: 'available' }],
    nodes: [control.node],
  };
}

/***
 * Request new bytes for one stored asset. Its identity, kind and name travel with the request so
 * that the host keeps every existing reference valid.
 */
function replaceInput(input: MediaPoolInput, asset: MediaAsset): AnkhAuthoringInputFragment {
  const identity = { name: asset.id, operation: 'mediaReplace' } as const;
  const capability = input.mutationCapabilities?.mediaReplace;
  const context = input.mutationContext;
  if (capability === undefined || context === undefined) return missingAuthority(identity);
  const control = createAnkhAuthoringActionControl({
    capability,
    id: `ankh-media-replace-${encodeURIComponent(asset.id)}`,
    input: {
      ...context.input,
      kind: { kind: 'literal', value: asset.kind },
      mediaId: { kind: 'literal', value: asset.id },
      name: { kind: 'literal', value: asset.name },
    },
    label: `Replace ${asset.name} (${asset.id})`,
  });
  return {
    bindings: withOwnProperty({}, control.node.id, control.binding),
    inputs: [{ ...identity, availability: 'available' }],
    nodes: [control.node],
  };
}

/*** Request removal of one unreferenced entry by its canonical media identity. */
function removeInput(
  input: MediaPoolInput,
  mediaId: string,
  name: string,
): AnkhAuthoringInputFragment {
  const identity = { name: mediaId, operation: 'mediaRemove' } as const;
  const capability = input.mutationCapabilities?.mediaRemove;
  const context = input.mutationContext;
  if (capability === undefined || context === undefined) return missingAuthority(identity);
  const control = createAnkhAuthoringActionControl({
    capability,
    id: `ankh-media-remove-${encodeURIComponent(mediaId)}`,
    input: { ...context.input, mediaId: { kind: 'literal', value: mediaId } },
    label: `Remove ${name} (${mediaId})`,
  });
  return {
    bindings: withOwnProperty({}, control.node.id, control.binding),
    inputs: [{ ...identity, availability: 'available' }],
    nodes: [control.node],
  };
}

/*** Report a control the host has not authorized or given request context. */
function missingAuthority(
  identity: Pick<AnkhAuthoringInputConfiguration, 'name' | 'operation'>,
): AnkhAuthoringInputFragment {
  return unavailable(
    identity,
    'The host has not supplied the matching manifest mutation capability and context.',
  );
}

/*** Keep a control that lacks an owner input explicit rather than rendering it. */
function unavailable(
  identity: Pick<AnkhAuthoringInputConfiguration, 'name' | 'operation'>,
  reason: string,
): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [{ ...identity, availability: 'unavailable', reason }],
    nodes: [],
  };
}
