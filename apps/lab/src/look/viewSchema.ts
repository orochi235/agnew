import { f, resolveConfigSchema } from '@weasel-js/labkit';
import { AUTO_ROTATE_LABELS, AUTO_ROTATES, COLOR_FILTERS, DEFAULT_VIEW, FIT_MODES, PALETTES, PINNED_VIEW, SHAPE_NAMES, SHAPES, STYLE_KIND, STYLES, type Style } from 'agnew/three';

const isStyle = (style: Style) => (c: Record<string, unknown>) => c.style === style;
const drawsLines = (c: Record<string, unknown>) => STYLE_KIND[c.style as Style] === 'line';

export const viewSchema = resolveConfigSchema(
  f.schema({
    style: f.enum(DEFAULT_VIEW.style, [...STYLES]).label('Style'),
    palette: f.enum(DEFAULT_VIEW.palette, Object.keys(PALETTES)).label('Palette'),
    background: f.color(DEFAULT_VIEW.background).label('Background'),
    bloom: f.number(PINNED_VIEW.bloom).range(0, 3).step(0.05).label('Bloom').auto(),
    lineWidth: f.number(PINNED_VIEW.lineWidth).range(0.5, 6).step(0.1).label('Line width').suffix('px').auto().showIf(drawsLines),
    lineOpacity: f.number(PINNED_VIEW.lineOpacity).range(0.02, 1).step(0.01).label('Line opacity').auto().showIf(drawsLines),
    tubeRadius: f.number(DEFAULT_VIEW.tubeRadius).range(0.002, 0.06).step(0.001).label('Tube radius').showIf(isStyle('tube')),
    ribbonWidth: f.number(DEFAULT_VIEW.ribbonWidth).range(0.005, 0.15).step(0.001).label('Ribbon width').showIf(isStyle('ribbon')),
    ribbonTwist: f.number(DEFAULT_VIEW.ribbonTwist).range(0, 400).step(1).label('Ribbon twists').showIf(isStyle('ribbon')),
    hue: f.number(DEFAULT_VIEW.hue).range(-180, 180).step(1).label('Hue').suffix('°'),
    filter: f.enum(DEFAULT_VIEW.filter, [...COLOR_FILTERS]).label('Filter'),
    autoRotate: f
      .enum(
        DEFAULT_VIEW.autoRotate,
        AUTO_ROTATES.map((value) => ({ value, label: AUTO_ROTATE_LABELS[value] })),
      )
      .label('Auto-rotate')
      .describe('Orbit swings the camera around the vertical; spin and tumble turn the curve itself; fling keeps it turning the way you throw it with a drag.'),
    fit: f
      .enum(DEFAULT_VIEW.fit, [...FIT_MODES])
      .label('Fit')
      .describe('Orbit keeps the whole curve in view from any angle; tight fills the frame from this one.'),
    shape: f
      .enum(
        DEFAULT_VIEW.shape,
        SHAPE_NAMES.map((value) => ({ value, label: SHAPES[value].label })),
      )
      .label('Shape')
      .describe('Frame the picture as a rect of this shape, for a banner or a sidebar. Picking one zooms in and turns to the angle that fills it most.'),
    ratioW: f
      .number(DEFAULT_VIEW.ratioW)
      .range(1, 200)
      .step(1)
      .input()
      .label('Width')
      .describe('The frame is Width : Height. Typing one switches the shape to Custom.')
      .showIf((c) => c.shape !== 'free'),
    ratioH: f
      .number(DEFAULT_VIEW.ratioH)
      .range(1, 200)
      .step(1)
      .input()
      .label('Height')
      .showIf((c) => c.shape !== 'free'),
    stretch: f
      .boolean(DEFAULT_VIEW.stretch)
      .label('Stretch to shape')
      .describe("Scale the curve toward the shape's proportions so it fills the rect.")
      .showIf((c) => c.shape !== 'free'),
    azimuth: f
      .number(PINNED_VIEW.azimuth)
      .range(-180, 180)
      .step(0.5)
      .label('Azimuth')
      .suffix('°')
      .describe('Camera direction around the vertical. 0 looks straight down the z axis.')
      .auto(),
    elevation: f
      .number(PINNED_VIEW.elevation)
      .range(-89, 89)
      .step(0.5)
      .label('Elevation')
      .suffix('°')
      .describe('Camera height above the horizon. Azimuth 0 and any elevation keeps the x axis level.')
      .auto(),
    layers: f.group({
      curve: f.boolean(DEFAULT_VIEW.layers.curve).label('Curve'),
      trace: f.boolean(DEFAULT_VIEW.layers.trace).label('Trace'),
      mechanism: f.boolean(DEFAULT_VIEW.layers.mechanism).label('Mechanism'),
    }),
    gpu: f
      .boolean(DEFAULT_VIEW.gpu)
      .label('GPU lines')
      .describe('Draw neon and ink lines on the GPU, so a moving curve redraws without rebuilding.'),
  }),
);
