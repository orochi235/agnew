import { DEFAULT_VIEW, PINNED_VIEW } from 'agnew/three';
import { expect, it } from 'vitest';
import { viewSchema } from './viewSchema';

type Node = { default?: unknown; children?: Record<string, Node> };
const defaults = (node: Node): unknown =>
  node.children ? Object.fromEntries(Object.entries(node.children).map(([key, n]) => [key, defaults(n)])) : node.default;

it('the panel has every view setting, at the default the view itself starts from', () => {
  expect(defaults(viewSchema.group as Node)).toEqual({ ...DEFAULT_VIEW, ...PINNED_VIEW });
});
