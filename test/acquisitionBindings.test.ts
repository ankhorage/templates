import {
  createRuntimeMemoryStateAdapter,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';
import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

/** Resolve cached Zefix rows through the Acquisition table binding with one reactive session state. */
function resolveAcquisitionRows(args: {
  readonly state: Record<string, string>;
  readonly rows: readonly Record<string, string>[];
}) {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const expression = manifest.dataBindings?.['zefix-search-results']?.props?.rows?.value;
  if (expression === undefined) throw new Error('Acquisition must bind result rows.');
  return resolveRuntimeBindingExpressionSync(expression, {
    resultSlots: { 'acquisition.zefix.search': args.rows },
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: {
        acquisition: {
          lastSearchMode: args.state['acquisition.lastSearchMode'] ?? '',
          canton: args.state['acquisition.canton'] ?? '',
          status: args.state['acquisition.status'] ?? '',
        },
      },
    }),
  });
}

test('Acquisition locally filters only full-company UID results reactively', () => {
  const rows: readonly Record<string, string>[] = [
    { uid: 'CHE-1', canton: 'ZH', status: 'ACTIVE' },
    { uid: 'CHE-2', canton: 'ZH', status: 'CANCELLED' },
    { uid: 'CHE-3', canton: 'BE', status: 'ACTIVE' },
    { uid: 'CHE-4', status: 'ACTIVE' },
  ];
  const nameState = {
    'acquisition.lastSearchMode': 'name',
    'acquisition.canton': 'ZH',
    'acquisition.status': 'active',
  };
  const uidState = { ...nameState, 'acquisition.lastSearchMode': 'uid' };

  expect(resolveAcquisitionRows({ state: nameState, rows })).toEqual(rows);
  expect(resolveAcquisitionRows({ state: uidState, rows })).toEqual([
    { uid: 'CHE-1', canton: 'ZH', status: 'ACTIVE' },
  ]);
  expect(
    resolveAcquisitionRows({
      state: { ...uidState, 'acquisition.canton': '', 'acquisition.status': 'all' },
      rows,
    }),
  ).toEqual(rows);
});

test('Acquisition activates one company independently of checkbox selection', () => {
  const bindings = resolveTemplate('business_productivity', 'acquisition').createAppManifest()
    .dataBindings?.['zefix-search-results'];
  const activation = bindings?.events?.rowActivate;

  expect(bindings?.props?.activeRowId).toMatchObject({
    value: {
      kind: 'fallback',
      value: { capability: 'state.acquisition', path: 'activeCompanyUid' },
    },
  });
  expect(bindings?.props).not.toHaveProperty('selectedRowIds');
  expect(bindings?.events).not.toHaveProperty('selectionChange');
  expect(activation).toHaveLength(4);
  expect(activation?.[0]).toMatchObject({
    target: { capability: 'api.zefix.company.get-by-uid' },
    when: { operator: 'neq' },
  });
  expect(JSON.stringify(activation?.[1])).toContain('acquisition.selectedCompany');
  expect(JSON.stringify(activation?.[2])).toContain('acquisition.activeCompanyUid');
  expect(JSON.stringify(activation?.[3])).toContain('acquisition.activePane');
  expect(JSON.stringify(bindings?.props?.rows)).toContain('"kind":"filter"');
});
