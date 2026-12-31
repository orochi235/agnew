import { ControlPanel, f, resolveConfigSchema } from '@weasel-js/labkit';
import type { Design } from 'agnew';
import { presetFor, presetOptions } from '../presets/options';
import { useSavedPresets } from '../presets/saved';
import { MotionFields } from './MotionFields';

const NONE = '';
const WEIGHT_RANGE = { min: 0, max: 1, step: 0.01 };

const weightSchema = resolveConfigSchema(
  f.schema({
    weight: f
      .number(0.5)
      .range(WEIGHT_RANGE.min, WEIGHT_RANGE.max)
      .step(WEIGHT_RANGE.step)
      .label('Morph')
      .describe('0 draws this curve, 1 the other, and between blends them point by point.'),
  }),
);

interface Props {
  design: Design;
  onChange(design: Design): void;
}

/** A second curve the design blends toward, and how far, which can move too. */
export function MorphEditor({ design, onChange }: Props) {
  const saved = useSavedPresets();
  const morph = design.morph;
  const pick = (value: string) => {
    if (value === NONE) {
      const { morph: _m, ...rest } = design;
      onChange(rest);
      return;
    }
    const other = presetFor(value, saved)?.design;
    if (!other) return;
    onChange({
      ...design,
      morph: { ...morph, weight: morph?.weight ?? 0.5, name: value, to: { blocks: other.blocks, turns: other.turns } },
    });
  };
  const options = presetOptions(saved);
  const known = options.some((o) => o.value === morph?.name);

  return (
    <div className="ag-morph">
      <select value={morph ? (known ? morph.name : 'custom') : NONE} aria-label="Morph toward" onChange={(e) => pick(e.target.value)}>
        <option value={NONE}>No morph</option>
        {morph && !known && <option value="custom">Morph toward its own curve</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            Morph toward {o.label}
          </option>
        ))}
      </select>
      {morph && (
        <>
          <ControlPanel
            schema={weightSchema}
            config={{ weight: morph.weight }}
            setConfig={(_p, v) => onChange({ ...design, morph: { ...morph, weight: v as number } })}
            spacing="tight"
          />
          {morph.motion ? (
            <>
              <button
                className="ag-btn"
                type="button"
                onClick={() => {
                  const { motion: _m, ...still } = morph;
                  onChange({ ...design, morph: still });
                }}
              >
                Hold the morph still
              </button>
              <MotionFields
                motion={morph.motion}
                value={morph.weight}
                range={WEIGHT_RANGE}
                onChange={(motion) => onChange({ ...design, morph: { ...morph, motion } })}
              />
            </>
          ) : (
            <button
              className="ag-btn"
              type="button"
              onClick={() => onChange({ ...design, morph: { ...morph, motion: { kind: 'wave', shape: 'sine', cycles: 1, depth: 0.5, phase: 0 } } })}
            >
              Animate the morph
            </button>
          )}
        </>
      )}
    </div>
  );
}
