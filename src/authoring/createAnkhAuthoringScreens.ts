import type { UiNode } from '@ankhorage/contracts';

import type {
  AnkhAuthoringProjection,
  AnkhAuthoringProjections,
} from '../types/ankh-authoring-projections.js';
import type { AnkhAuthoringScreens } from '../types/ankh-authoring.js';

/*** Place owner-projected regions in the authoring screens that own their presentation. */
export function createAnkhAuthoringScreens(
  projections: AnkhAuthoringProjections,
  actions: Readonly<Record<'bindings' | 'media' | 'properties' | 'screens', readonly UiNode[]>>,
): AnkhAuthoringScreens {
  return {
    ...media(projections, actions.media),
    ...screenRegistry(projections, actions.screens),
    ...screenDetail(projections),
    theme: screen('ankh-theme', 'Theme', [projections.theme.node]),
    'theme-colors': screen('ankh-theme-colors', 'Theme colors', [
      ...projections.themeColors.map(node),
      ...(projections.themeColorConfig ? [projections.themeColorConfig.node] : []),
    ]),
    ...themeSection(projections.themeTypography, 'typography'),
    ...themeSection(projections.themeSpacing, 'spacing'),
    ...themeSection(projections.themeRadii, 'radii'),
    ...themeSection(projections.themeShadows, 'shadows'),
    ...componentRecipe(projections),
    ...properties(projections, actions.properties),
    ...bindings(projections, actions.bindings),
    ...masterDetail(projections),
  };
}

/*** Render the media pool whenever the host supplied the manifest authority that owns its inventory. */
function media(
  projections: AnkhAuthoringProjections,
  actions: readonly UiNode[],
): Readonly<Record<string, UiNode>> {
  const pool = projections.media;
  return pool ? { media: { ...pool, children: [...(pool.children ?? []), ...actions] } } : {};
}

/*** Render screen collection actions only beside the supplied screen registry. */
function screenRegistry(
  projections: AnkhAuthoringProjections,
  actions: readonly UiNode[],
): Readonly<Record<string, UiNode>> {
  return projections.screenRegistry
    ? { screens: screen('ankh-screens', 'Screens', [projections.screenRegistry.node, ...actions]) }
    : {};
}

/*** Require both selected-screen owner values before representing screen detail as available. */
function screenDetail(projections: AnkhAuthoringProjections): Readonly<Record<string, UiNode>> {
  const { metadata, requirements } = projections;
  return metadata && requirements
    ? {
        'screen-detail': screen('ankh-screen-detail', 'Screen details', [
          metadata.node,
          requirements.node,
        ]),
      }
    : {};
}

/*** Render one supplied optional theme section without fabricating an absent token value. */
function themeSection(
  projection: AnkhAuthoringProjection | undefined,
  section: 'radii' | 'shadows' | 'spacing' | 'typography',
): Readonly<Record<string, UiNode>> {
  return projection
    ? {
        [`theme-${section}`]: screen(`ankh-theme-${section}`, `Theme ${section}`, [
          projection.node,
        ]),
      }
    : {};
}

/*** Render the selected component recipe only when it could be projected. */
function componentRecipe(projections: AnkhAuthoringProjections): Readonly<Record<string, UiNode>> {
  const recipe = projections.componentRecipe;
  return recipe && 'node' in recipe
    ? {
        'theme-component': screen('ankh-theme-component', `${recipe.recipeName} recipe`, [
          recipe.node,
        ]),
      }
    : {};
}

/*** Render property actions only with the selected node that owns their value path. */
function properties(
  projections: AnkhAuthoringProjections,
  actions: readonly UiNode[],
): Readonly<Record<string, UiNode>> {
  return projections.uiNode
    ? { properties: screen('ankh-properties', 'Properties', [projections.uiNode.node, ...actions]) }
    : {};
}

/*** Render binding actions only with the binding registry that owns their value paths. */
function bindings(
  projections: AnkhAuthoringProjections,
  actions: readonly UiNode[],
): Readonly<Record<string, UiNode>> {
  return projections.componentDataBindingRegistry
    ? {
        bindings: screen('ankh-bindings', 'Bindings', [
          projections.componentDataBindingRegistry.node,
          ...actions,
        ]),
      }
    : {};
}

/*** Render the master-detail relationship of the host-selected Stack. */
function masterDetail(projections: AnkhAuthoringProjections): Readonly<Record<string, UiNode>> {
  const relationship = projections.masterDetail;
  return relationship && 'node' in relationship
    ? {
        'master-detail': screen('ankh-master-detail-screen', 'Master-detail navigation', [
          relationship.node,
        ]),
      }
    : {};
}

/*** Select one projected node for normal screen composition. */
function node(projection: AnkhAuthoringProjection): UiNode {
  return projection.node;
}

/*** Create a normal manifest UI root around one or more owner-projected regions. */
function screen(id: string, title: string, children: readonly UiNode[]): UiNode {
  return {
    id,
    type: 'Screen',
    children: [{ id: `${id}-title`, type: 'Heading', props: { text: title } }, ...children],
  };
}
