import { f, resolveConfigSchema, type ResolvedConfig } from '@weasel-js/labkit';
import { BLOCK_KINDS } from 'agnew';

/** Each block kind's panel, by kind. */
export const BLOCK_SCHEMAS: Readonly<Record<string, ResolvedConfig>> = Object.fromEntries(
  BLOCK_KINDS.map((k) => [k.kind, resolveConfigSchema(f.params(k.params))]),
);
