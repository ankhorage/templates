import type { AppManifest, ScreenSpec, UiNode } from '@ankhorage/contracts';
import type { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

type ComponentMeta = (typeof ZORA_COMPONENT_META)[string];

/*** One authorable component as presented by a component picker. */
export interface ComponentPickerCatalogEntry {
  readonly category: ComponentMeta['category'];
  readonly label: string;
  readonly type: string;
  readonly description?: string;
  readonly icon?: NonNullable<ComponentMeta['blueprint']>['icon'];
}

/*** Explicit identity and component type of one unattached node. */
export interface CreateComponentNodeInput {
  readonly id: string;
  readonly type: string;
}

export type CreateComponentNodeResult =
  | { readonly node: UiNode; readonly ok: true }
  | { readonly ok: false; readonly reason: 'invalid-node-id' | 'unsupported-component' };

/*** Explicit identities and display name of one blank screen. */
export interface CreateBlankScreenInput {
  readonly id: string;
  readonly name: string;
  readonly rootNodeId: string;
}

export type CreateBlankScreenSpecResult =
  | {
      readonly ok: false;
      readonly reason:
        'invalid-node-id' | 'invalid-screen-id' | 'invalid-screen-name' | 'unsupported-component';
    }
  | { readonly ok: true; readonly screen: ScreenSpec };

export type CreateScreenResult<TManifest extends Pick<AppManifest, 'screens'>> =
  | { readonly manifest: TManifest; readonly ok: true }
  | {
      readonly ok: false;
      readonly reason:
        | 'existing-node-id'
        | 'existing-screen-id'
        | Extract<CreateBlankScreenSpecResult, { ok: false }>['reason'];
    };
