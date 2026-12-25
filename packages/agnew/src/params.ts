import type { ParamBoolean, ParamEnum, ParamNumber } from '@weasel-js/prefs-schema';

/** A block parameter: weasel's plain-data description of one, with the fields
 *  agnew counts on filled in. Any UI can build a control for it; labkit's
 *  `f.params` builds a panel from a whole `ParamSpecs`. */
export type ParamSpec = NumberParam | BooleanParam | ChoiceParam;

/** A block's params by key, in the order a panel lists them: a weasel `ParamShape`. */
export type ParamSpecs = Readonly<Record<string, ParamSpec>>;

/** With `auto`, the value may be `'auto'`, worked out from context when the
 *  design is evaluated (see `BlockKind.autoParam`); `auto.on` starts it there. */
export interface NumberParam extends ParamNumber {
  label: string;
  default: number;
  min: number;
  max: number;
  step: number;
}

export interface BooleanParam extends ParamBoolean {
  label: string;
  default: boolean;
}

export interface ChoiceParam extends ParamEnum {
  label: string;
  default: string;
  options: readonly string[];
}

/** A value worked out from context rather than set: a block param, a
 *  design's samples, or a view setting. */
export const AUTO = 'auto';
export type Auto = typeof AUTO;

export type ParamValue = number | boolean | string;
export type ParamValues = Record<string, ParamValue>;

export function defaultParams(specs: ParamSpecs): ParamValues {
  const out: ParamValues = {};
  for (const [key, s] of Object.entries(specs)) out[key] = s.kind === 'number' && s.auto?.on ? AUTO : s.default;
  return out;
}

export const num = (
  label: string,
  def: number,
  min: number,
  max: number,
  step: number,
  suffix?: string,
): NumberParam => ({ kind: 'number', label, default: def, min, max, step, ...(suffix === undefined ? {} : { suffix }) });

export const choice = (label: string, def: string, options: readonly string[]): ChoiceParam => ({
  kind: 'enum',
  label,
  default: def,
  options,
});

/** A number param that may also be `'auto'`, and starts that way. */
export const autoNum = (...args: Parameters<typeof num>): NumberParam => ({ ...num(...args), auto: { on: true } });
