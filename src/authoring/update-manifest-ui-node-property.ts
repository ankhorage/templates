import { type AppManifest } from '@ankhorage/contracts';
import { withoutOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ResolvedManifestUiNode,
  UpdateManifestUiNodePropertyInput,
  UpdateManifestUiNodePropertyResult,
} from '../types/manifest-authoring.js';

import { createPropertyContract } from './createPropertyContract.js';
import { findRejectedColorReference } from './findRejectedColorReference.js';
import { listMediaAssets } from './listMediaAssets.js';
import { listThemeSwatchIds } from './listThemeSwatchIds.js';
import { resolveManifestUiNode } from './resolve-manifest-ui-node.js';
import { updateUiNode } from './ui-node-lists.js';

/***
 * Immutably update one literal instance-authorable manifest property through ZORA metadata. Color
 * references are checked in the theme and modes Contracts applies to the node, including a
 * registered `themeId` scope. ZORA does not yet fully resolve such a scope, so an accepted
 * reference there does not imply that it renders from the scoped theme. A media property takes a
 * reference to a compatible registered asset, or `null` to remove the reference it holds.
 */
export function updateManifestUiNodeProperty(
  manifest: AppManifest,
  input: UpdateManifestUiNodePropertyInput,
): UpdateManifestUiNodePropertyResult {
  const resolution = resolveManifestUiNode(manifest, input.nodeId, input.screenId);
  if (resolution.status === 'rejected') return resolution;

  const { resolved } = resolution;
  const unauthorized = getUpdateDiagnostic(manifest, input, resolved);
  if (unauthorized) return reject(input.nodeId, unauthorized);
  const updatedManifest = createUpdatedManifest(manifest, input, resolved);
  const broken = findRejectedColorReference(manifest, updatedManifest, (issue) =>
    isWrittenValue(issue, input, resolved),
  );
  if (broken !== undefined) {
    return reject(
      input.nodeId,
      diagnostic('invalid-color-reference', broken, input.nodeId, resolved.path),
    );
  }
  const updatedResolution = resolveManifestUiNode(updatedManifest, input.nodeId, input.screenId);
  if (updatedResolution.status === 'rejected') return updatedResolution;
  return {
    status: 'updated',
    diagnostics: [],
    manifest: updatedManifest,
    resolved: updatedResolution.resolved,
  };
}

/*** Reject a mutation that is not authorized by the selected component's published metadata. */
function getUpdateDiagnostic(
  manifest: AppManifest,
  input: UpdateManifestUiNodePropertyInput,
  resolved: ResolvedManifestUiNode,
): ManifestUiNodeAuthoringDiagnostic | undefined {
  const component = ZORA_COMPONENT_META[resolved.node.type];
  if (!component)
    return diagnostic(
      'unknown-component',
      `Node "${input.nodeId}" uses unknown component "${resolved.node.type}".`,
      input.nodeId,
      resolved.path,
    );
  const property = component.props[input.property];
  if (!property)
    return diagnostic(
      'unknown-property',
      `Component "${component.name}" does not define property "${input.property}".`,
      input.nodeId,
      resolved.path,
    );
  if (property.authoring?.authority !== 'instance')
    return diagnostic(
      'non-instance-property',
      `Property "${input.property}" is not instance-authorable.`,
      input.nodeId,
      resolved.path,
    );
  if (isBoundProperty(manifest, input))
    return diagnostic(
      'bound-property',
      `Property "${input.property}" is bound and cannot be replaced with a literal.`,
      input.nodeId,
      resolved.path,
    );
  const contract = createPropertyContract(
    property,
    listRegisteredSwatchIds(manifest),
    listMediaAssets(manifest),
  );
  if (contract?.accepts(input.value, resolved.node.props?.[input.property])) return undefined;
  return diagnostic(
    'invalid-property-value',
    `The value does not match the published contract of ${component.name}.${input.property}.`,
    input.nodeId,
    resolved.path,
  );
}

/***
 * List every swatch name some registered theme mode defines. This only bounds the value's shape:
 * which theme and modes apply to the node is decided by the reference check of the result.
 */
function listRegisteredSwatchIds(manifest: AppManifest): readonly string[] {
  return [
    ...new Set(
      Object.values(manifest.themes).flatMap((theme) => [
        ...listThemeSwatchIds(theme, ['light']),
        ...listThemeSwatchIds(theme, ['dark']),
      ]),
    ),
  ];
}

/*** Recognize a reference issue inside the property value being written. */
function isWrittenValue(
  { nodeId, path, screenId }: { nodeId: string; path: string; screenId: string },
  input: UpdateManifestUiNodePropertyInput,
  resolved: ResolvedManifestUiNode,
): boolean {
  const written = `props.${input.property}`;
  return (
    screenId === resolved.screenId &&
    nodeId === input.nodeId &&
    (path === written || path.startsWith(`${written}.`) || path.startsWith(`${written}[`))
  );
}

/*** Copy the selected screen root after the unique node has been resolved. */
function createUpdatedManifest(
  manifest: AppManifest,
  input: UpdateManifestUiNodePropertyInput,
  resolved: ResolvedManifestUiNode,
): AppManifest {
  const screen = manifest.screens[resolved.screenId];
  if (!screen) throw new Error(`Resolved screen "${resolved.screenId}" is missing.`);
  const removesMedia =
    input.value === null &&
    ZORA_COMPONENT_META[resolved.node.type]?.props[input.property]?.type === 'media';
  return {
    ...manifest,
    screens: {
      ...manifest.screens,
      [resolved.screenId]: {
        ...screen,
        root: updateUiNode(screen.root, input.nodeId, (node) => ({
          ...node,
          props: removesMedia
            ? withoutOwnProperty(node.props ?? {}, input.property)
            : { ...node.props, [input.property]: input.value },
        })),
      },
    },
  };
}

/*** Identify a literal property that has a retained manifest binding. */
function isBoundProperty(manifest: AppManifest, input: UpdateManifestUiNodePropertyInput): boolean {
  return Object.values(manifest.dataBindings ?? {}).some(
    (binding) => binding.componentId === input.nodeId && Boolean(binding.props?.[input.property]),
  );
}

/*** Build a consistent diagnostic for one rejected authoring request. */
function diagnostic(
  code: ManifestUiNodeAuthoringDiagnostic['code'],
  message: string,
  nodeId: string,
  path: string,
): ManifestUiNodeAuthoringDiagnostic {
  return { code, message, nodeId, path };
}

/*** Create the explicit rejected result returned by manifest-node authoring operations. */
function reject(
  nodeId: string,
  diagnostic: ManifestUiNodeAuthoringDiagnostic,
): UpdateManifestUiNodePropertyResult {
  return { status: 'rejected', diagnostics: [{ ...diagnostic, nodeId }] };
}
