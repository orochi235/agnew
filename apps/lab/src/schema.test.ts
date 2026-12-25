import { BLOCK_KINDS } from 'agnew';
import { expect, it } from 'vitest';
import { BLOCK_SCHEMAS } from './schema';

it.each(BLOCK_KINDS.map((k) => [k.kind, k] as const))('the %s panel shows every param in order, at its own default', (kind, k) => {
  const { children } = BLOCK_SCHEMAS[kind].group;
  expect(Object.entries(children).map(([key, leaf]) => [key, (leaf as { default?: unknown }).default])).toEqual(
    Object.entries(k.params).map(([key, p]) => [key, p.default]),
  );
});
