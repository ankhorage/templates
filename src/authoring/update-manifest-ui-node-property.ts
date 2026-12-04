import { type AppManifest, parseAppManifest, type UiNode } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META, type ZoraComponentPropSchema } from '@ankhorage/zora/metadata';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ResolvedManifestUiNode,
  UpdateManifestUiNodePropertyInput,
  UpdateManifestUiNodePropertyResult,
} from '../types/manifest-authoring';
import { resolveManifestUiNode } from './resolve-manifest-ui-node';

/*** Immutably update one literal instance-authorable manifest property through ZORA metadata. */
export function updateManifestUiNodeProperty(
  manifest: AppManifest,
  input: UpdateManifestUiNodePropertyInput,
): UpdateManifestUiNodePropertyResult {
  const resolution = resolveManifestUiNode(manifest, input.nodeId);
  if (resolution.status === 'rejected') return resolution;

  const { resolved } = resolution;
  const diagnostic = getUpdateDiagnostic(manifest, input, resolved);
  if (diagnostic) return reject(input.nodeId, diagnostic);
  const updatedManifest = createUpdatedManifest(manifest, input, resolved);
  const parsed = parseAppManifest(updatedManifest);
  if (!parsed.ok) {
    return reject(input.nodeId, {
      code: 'invalid-manifest',
      message: parsed.message,
      nodeId: input.nodeId,
      path: resolved.path,
    });
  }
  return { status: 'updated', diagnostics: [], manifest: updatedManifest, resolved };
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
  return isValidPropertyValue(input.value, property)
    ? undefined
    : diagnostic(
        'invalid-property-value',
        `Value is invalid for ${component.name}.${input.property}.`,
        input.nodeId,
        resolved.path,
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

/*** Validate one literal property value against the published ZORA property schema. */
function isValidPropertyValue(value: unknown, schema: ZoraComponentPropSchema): boolean {
  const validators: Readonly<Record<ZoraComponentPropSchema['type'], () => boolean>> = {
    action: () => false,
    array: () =>
      Array.isArray(value) &&
      (schema.itemSchema
        ? value.every((item) => isValidStructuredValue(item, schema))
        : isLiteral(value)),
    boolean: () => typeof value === 'boolean',
    color: () => typeof value === 'string',
    enum: () => schema.enum?.includes(value as never) ?? false,
    imageAsset: () => isRecord(value),
    media: () => isRecord(value),
    number: () => typeof value === 'number' && Number.isFinite(value),
    object: () => isValidStructuredValue(value, schema),
    radius: () => typeof value === 'number' || typeof value === 'string',
    shadow: () => typeof value === 'string',
    spacing: () => typeof value === 'number' || typeof value === 'string',
    string: () => typeof value === 'string',
    typographySize: () => typeof value === 'string',
    typographyWeight: () => typeof value === 'string',
  };
  return validators[schema.type]();
}

/*** Validate metadata-described object fields without imposing fields the schema does not require. */
function isValidStructuredValue(value: unknown, schema: ZoraComponentPropSchema): boolean {
  if (!isRecord(value) || !isLiteral(value)) return false;
  return (schema.itemSchema ?? []).every(({ key, schema: itemSchema }) => {
    const item = Object.entries(value).find(([itemKey]) => itemKey === key)?.[1];
    return item === undefined || isValidPropertyValue(item, itemSchema);
  });
}

/*** Recognize the serializable literal values permitted in manifest component properties. */
function isLiteral(value: unknown): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isLiteral);
  return isRecord(value) && Object.values(value).every(isLiteral);
}

/*** Recognize serializable object candidates without accepting arrays as property records. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
