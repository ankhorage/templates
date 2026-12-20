import { expect, test } from 'bun:test';

import type {
  ComponentDataBindingRegistry,
  EventBinding,
  PropBinding,
  UiNode,
} from '@ankhorage/contracts';

import {
  appendBindingEvent,
  moveBindingEvent,
  removeBindingEvent,
  removeBindingProp,
  upsertBindingProp,
} from '../src';
import * as authoring from '../src/authoring';

const button: UiNode = { id: 'save', type: 'Button' };
const title: PropBinding = { value: { kind: 'literal', value: 'Title' } };
const label: PropBinding = { value: { kind: 'literal', value: 'Label' } };
const replacement: PropBinding = { value: { kind: 'literal', value: 'Replaced' } };
const submit: EventBinding = { target: { capability: 'form.submit' } };
const track: EventBinding = { target: { capability: 'analytics.track' } };

const registry = (): ComponentDataBindingRegistry => ({
  other: { componentId: 'other', componentType: 'Text', props: { text: title } },
  save: { componentId: 'stale', componentType: 'Stale', props: { title, label } },
});

test('exposes the binding mutations through the root and authoring entrypoints', () => {
  expect(authoring.upsertBindingProp).toBe(upsertBindingProp);
  expect(authoring.appendBindingEvent).toBe(appendBindingEvent);
  expect(authoring.moveBindingEvent).toBe(moveBindingEvent);
  expect(authoring.removeBindingEvent).toBe(removeBindingEvent);
  expect(authoring.removeBindingProp).toBe(removeBindingProp);
});

test('removes and reorders only actions from an ordered event-binding sequence', () => {
  const appended = appendBindingEvent(
    appendBindingEvent(registry(), button, 'onPress', submit),
    button,
    'onPress',
    track,
  );
  const moved = moveBindingEvent(appended, button, 'onPress', 1, 0);
  const removed = removeBindingEvent(moved, button, 'onPress', 1);
  const cleared = removeBindingEvent(removed, button, 'onPress', 0);

  expect(moved.save?.events?.onPress).toEqual([track, submit]);
  expect(removed.save?.events?.onPress).toEqual([track]);
  expect(cleared.save?.events).toBeUndefined();
  expect(cleared.save?.props).toEqual({ title, label });
  expect(
    removeBindingEvent(appendBindingEvent({}, button, 'onPress', submit), button, 'onPress', 0),
  ).toEqual({});
  expect(moveBindingEvent(appended, button, 'onPress', 0, 0)).toBe(appended);
  expect(moveBindingEvent(appended, button, 'onPress', 0, 2)).toBe(appended);
  expect(removeBindingEvent(appended, button, 'onPress', -1)).toBe(appended);
});

test('upserts a prop binding, normalizes identity, and leaves foreign bindings untouched', () => {
  const before = registry();
  const added = upsertBindingProp(before, button, 'disabled', replacement);
  const replaced = upsertBindingProp(before, button, 'title', replacement);

  expect(added.save).toEqual({
    componentId: 'save',
    componentType: 'Button',
    props: { title, label, disabled: replacement },
  });
  expect(replaced.save?.props).toEqual({ title: replacement, label });
  expect(added.other).toBe(before.other);
  expect(before).toEqual(registry());
});

test('creates a registry entry for a node without bindings', () => {
  expect(upsertBindingProp({}, button, 'title', title)).toEqual({
    save: { componentId: 'save', componentType: 'Button', props: { title } },
  });
});

test('appends event bindings in order without replacing other events or props', () => {
  const first = appendBindingEvent(registry(), button, 'onPress', submit);
  const second = appendBindingEvent(first, button, 'onPress', track);
  const other = appendBindingEvent(second, button, 'onLongPress', track);

  expect(second.save?.events).toEqual({ onPress: [submit, track] });
  expect(other.save?.events).toEqual({ onPress: [submit, track], onLongPress: [track] });
  expect(other.save?.props).toEqual({ title, label });
  expect(first.save?.events).toEqual({ onPress: [submit] });
  expect(other.other).toBe(first.other);
});

test('removes one prop binding and keeps the remaining props, events, and foreign entries', () => {
  const before = appendBindingEvent(registry(), button, 'onPress', submit);
  const removed = removeBindingProp(before, button, 'title');

  expect(removed.save).toEqual({
    componentId: 'save',
    componentType: 'Button',
    props: { label },
    events: { onPress: [submit] },
  });
  expect(removed.other).toBe(before.other);
  expect(before.save?.props).toEqual({ title, label });
});

test('deletes the registry entry once its last binding is removed', () => {
  const single = upsertBindingProp({}, button, 'title', title);

  expect(removeBindingProp(single, button, 'title')).toEqual({});
  expect(
    Object.hasOwn(removeBindingProp(registry(), { id: 'other', type: 'Text' }, 'text'), 'other'),
  ).toBe(false);
});

test('returns the same registry when the prop binding does not exist', () => {
  const before = registry();

  expect(removeBindingProp(before, button, 'missing')).toBe(before);
  expect(removeBindingProp(before, { id: 'unbound', type: 'Text' }, 'text')).toBe(before);
});

test('treats prototype-named properties and nodes as ordinary own keys', () => {
  const polluted = upsertBindingProp({}, { id: '__proto__', type: 'Text' }, 'constructor', title);
  const keyed = appendBindingEvent({}, button, 'toString', submit);

  expect(Object.hasOwn(polluted, '__proto__')).toBe(true);
  expect(Object.getPrototypeOf(polluted)).toBe(Object.prototype);
  expect(keyed.save?.events && Object.hasOwn(keyed.save.events, 'toString')).toBe(true);
  expect(removeBindingProp({}, { id: 'x', type: 'Text' }, 'constructor')).toEqual({});
});
