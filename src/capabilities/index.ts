import type { Capability } from '@ankhorage/contracts/capability';

export const CAPABILITIES = [
  {
    id: 'templates.list',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
  },
  {
    id: 'templates.inspect',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
  },
  {
    id: 'templates.create',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
  },
  {
    id: 'templates.manifest.screen.upsert',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable screen registry upsert.',
  },
  {
    id: 'templates.manifest.screen.remove',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable screen registry removal.',
  },
  {
    id: 'templates.manifest.instance-property.update',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable instance property update.',
  },
  {
    id: 'templates.manifest.binding.prop.upsert',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable prop binding upsert.',
  },
  {
    id: 'templates.manifest.binding.prop.remove',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable prop binding removal.',
  },
  {
    id: 'templates.manifest.binding.event.append',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable event action append.',
  },
  {
    id: 'templates.manifest.binding.event.remove',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable event action removal.',
  },
  {
    id: 'templates.manifest.binding.event.move',
    owner: '@ankhorage/templates',
    access: ['invoke'],
    binding: { kind: 'action', bindableAs: ['target'] },
    description: 'Request a host-authorized immutable event action move.',
  },
] as const satisfies readonly Capability[];
