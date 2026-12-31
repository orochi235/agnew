import { ControlPanel, f, resolveConfigSchema, usePresentation } from '@weasel-js/labkit';
import { useMemo, useRef, useState } from 'react';
import { download, fileStem } from '../files';
import { PlayButton } from '../PlayButton';
import { refit, setNote, useAgnew, useAgnewView, useNote } from '../session';
import { presetFor, presetLabel, presetOptions, savedName, savedValue } from './options';
import { parsePresetFile, presetFile, removePreset, savePreset, useSavedPresets } from './saved';

/** The dropdown's value while the state matches no preset. */
const CUSTOM = 'custom';

/** Picking, saving and sharing presets, and the view's own actions. */
export function PresetPanel() {
  const { state, setState } = useAgnew();
  const viewRef = useAgnewView();
  const { enter: present } = usePresentation();
  const saved = useSavedPresets();
  const [name, setName] = useState(() => savedName(state.preset) ?? '');
  const note = useNote();
  const fileRef = useRef<HTMLInputElement>(null);

  const loadPreset = (value: string) => {
    setNote('');
    const found = presetFor(value, saved);
    if (!found) return;
    setState((s) => ({ ...s, ...found, preset: value }));
    setName(savedName(value) ?? '');
    refit(viewRef);
  };
  const save = () => {
    const n = name.trim() || 'Untitled';
    setName(n);
    const ok = savePreset(n, state);
    setState((s) => ({ ...s, preset: savedValue(n) }));
    setNote(ok ? `Saved “${n}” in this browser.` : 'This browser would not store it; use Save file instead.');
  };
  const remove = () => {
    const n = presetLabel(state.preset);
    removePreset(n);
    setState((s) => ({ ...s, preset: '' }));
    setNote(`Deleted “${n}”.`);
  };
  const saveFile = () => {
    const n = name.trim() || presetLabel(state.preset) || 'Untitled';
    download(presetFile(n, state), `${fileStem(n)}.agnew.json`);
  };
  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const p = parsePresetFile(await file.text());
      setState({ ...p.state, preset: '' });
      setName(p.name);
      setNote(`Loaded “${p.name}” from ${file.name}.${p.notice ? ` ${p.notice}` : ''}`);
      refit(viewRef);
    } catch (e) {
      setNote((e as Error).message);
    }
  };

  const options = useMemo(() => presetOptions(saved), [saved]);
  const known = options.some((o) => o.value === state.preset);
  const presetSchema = useMemo(() => {
    const shown = known ? options : [{ value: CUSTOM, label: 'Custom (unsaved)' }, ...options];
    return resolveConfigSchema(f.schema({ preset: f.enum<string>(CUSTOM, shown).label('Preset') }));
  }, [options, known]);

  return (
    <div className="ag-panel">
      <ControlPanel
        schema={presetSchema}
        config={{ preset: known ? state.preset : CUSTOM }}
        setConfig={(_p, v) => v !== CUSTOM && loadPreset(v as string)}
      />
      <form
        className="ag-buttons"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          className="ag-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Preset name"
          aria-label="Preset name"
        />
        <button className="ag-btn" type="submit">Save preset</button>
        {savedName(state.preset) !== null && (
          <button className="ag-btn" type="button" onClick={remove}>
            Delete
          </button>
        )}
      </form>
      <div className="ag-buttons">
        <button className="ag-btn" type="button" onClick={saveFile}>
          Save file
        </button>
        <button className="ag-btn" type="button" onClick={() => fileRef.current?.click()}>
          Load file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      {note && (
        <p className="ag-note" role="status">
          {note}
        </p>
      )}
      <div className="ag-buttons">
        <button className="ag-btn" type="button" onClick={() => viewRef.current?.fit()}>
          Fit view
        </button>
        <PlayButton onPress={() => viewRef.current?.restartTrace()}>Replay</PlayButton>
        <button className="ag-btn" type="button" onClick={() => navigator.clipboard?.writeText(location.href)}>
          Copy link
        </button>
        <button className="ag-btn" type="button" title="The picture alone. Escape returns." onClick={present}>
          Present
        </button>
      </div>
    </div>
  );
}
