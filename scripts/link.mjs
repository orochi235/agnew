// The lab's links, as `apps/lab/src/link.ts` writes them, for the scripts that open the lab on a state
// or read what it put in its URL.

import { packLink, unpackLink } from '@weasel-js/labkit/link';

const LINK = { version: 1 };

/** The hash that opens the lab on `state`: `{ preset, design, view }`, the design portable. */
export const labHash = (state) => `#${packLink(state, LINK)}`;

/** The state a lab URL's hash holds. */
export function stateIn(hash) {
  const read = unpackLink(hash, LINK);
  if (!read?.ok) throw new Error(`not a lab link: ${hash.slice(0, 40)}`);
  return read.value;
}
