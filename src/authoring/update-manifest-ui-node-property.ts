import { type AppManifest, type UiNode } from '@ankhorage/contracts';
import type { UiComponentPropSchema } from '@ankhorage/contracts/ui';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ResolvedManifestUiNode,
  UpdateManifestUiNodePropertyInput,
  UpdateManifestUiNodePropertyResult,
} from '../types/manifest-authoring.js';

import { resolveManifestUiNode } from './resolve-manifest-ui-node.js';

/*** Immutably update one literal instance-authorable manifest property through ZORA metadata. */
export function updateManifestUiNodeProperty(
  manifest: AppManifest,
  input: UpdateManifestUiNodePropertyInput,
): UpdateManifestUiNodePropertyResult {
  const resolution = resolveManifestUiNode(manifest, input.nodeId, input.screenId);
  if (resolution.status === 'rejected') return resolution;

  const { resolved } = resolution;
  const diagnostic = getUpdateDiagnostic(manifest, input, resolved);
  if (diagnostic) return reject(input.nodeId, diagnostic);
  const updatedManifest = createUpdatedManifest(manifest, input, resolved);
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
  if (isSupportedLiteralValue(property, input.value)) return undefined;
  return diagnostic(
    'invalid-property-value',
    `Only literal scalar values declared by ${component.name}.${input.property} are supported.`,
    input.nodeId,
    resolved.path,
  );
}

/*** Accept only the scalar literals and exact enum members that published component metadata declares. */
function isSupportedLiteralValue(property: UiComponentPropSchema, value: unknown): boolean {
  const { type: propertyType } = property;
  return (
    (propertyType === 'enum' && property.enum?.some((member) => member === value) === true) ||
    (propertyType === 'string' &&
      typeof value === 'string' &&
      (property.enum === undefined || property.enum.some((member) => member === value))) ||
    (propertyType === 'boolean' && typeof value === 'boolean') ||
    (propertyType === 'number' && typeof value === 'number' && Number.isFinite(value))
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
  return {
    ...manifest,
    screens: {
      ...manifest.screens,
      [resolved.screenId]: {
        ...screen,
        root: updateNodeProperty(screen.root, input.nodeId, input.property, input.value),
      },
    },
  };
}

/*** Copy only the selected node's branch while retaining every unrelated manifest value. */
function updateNodeProperty(
  node: UiNode,
  nodeId: string,
  property: string,
  value: unknown,
): UiNode {
  if (node.id === nodeId) return { ...node, props: { ...node.props, [property]: value } };
  return {
    ...node,
    ...(node.children
      ? {
          children: node.children.map((child) =>
            updateNodeProperty(child, nodeId, property, value),
          ),
        }
      : {}),
    ...(node.repeat?.empty
      ? {
          repeat: {
            ...node.repeat,
            empty: node.repeat.empty.map((child) =>
              updateNodeProperty(child, nodeId, property, value),
            ),
          },
        }
      : {}),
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
