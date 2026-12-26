import type { BindingInvocation } from '@ankhorage/contracts';

import { LAB_API } from '../constants/laboratory.js';
import type { LabList } from '../types/laboratory.js';

/*** Invoke the list operation of one collection into its screen result slot. */
export default function createLabList({ resource, slot }: LabList): BindingInvocation {
  return { capability: `${LAB_API}.${resource}.list`, result: slot };
}
