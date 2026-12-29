import { StepArrows } from '../components/SpacingArrows';
import { getStyleProp, setStyleProp } from '../utils/blockActions';
import {
  parseTextSizeIndex,
  textSizeIndexToCss,
  TEXT_SIZE_STEPS,
} from '../utils/spacingUtils';
import { Field, inputClass } from './propertyPanelFields';

/** Fonts loaded in canvas (Google) + common system faces. */
const FONT_OPTIONS = [
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Outfit, sans-serif', label: 'Outfit' },
  { value: '"Plus Jakarta Sans", sans-serif', label: 'Plus Jakarta Sans' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { value: '"Times New Roman", Times, serif', label: 'Times' },
  { value: 'system-ui, sans-serif', label: 'System' },
];

const TEXT_SIZE_LABELS = ['Small', 'Normal', 'Medium', 'Large', 'XL', '2XL', '3XL', '4XL', 'Huge'];

function fontFamilyKey(value) {
  if (!value || typeof value !== 'string') return '';
  return value.replace(/['"]/g, '').split(',')[0].trim().toLowerCase();
}

function matchFontOptionValue(cssValue) {
  const key = fontFamilyKey(cssValue);
  if (!key) return '';
  const found = FONT_OPTIONS.find((o) => fontFamilyKey(o.value) === key);
  return found ? found.value : '';
}

export function FontFamilyField({ selected, update }) {
  const current = getStyleProp(selected, 'font-family') || '';
  const matched = matchFontOptionValue(current);
  const selectValue = matched || (current ? '__custom__' : '');

  return (
    <Field label="Font">
      <select
        className={inputClass}
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value;
          if (!v || v === '__custom__') return;
          setStyleProp(selected, 'font-family', v);
          update();
        }}
      >
        <option value="">Default</option>
        {FONT_OPTIONS.map((f) => (
          <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
        {current && !matched && (
          <option value="__custom__">{current.replace(/['"]/g, '').split(',')[0].trim()}</option>
        )}
      </select>
    </Field>
  );
}

function TextSizeField({ selected, update }) {
  const idx = parseTextSizeIndex(getStyleProp(selected, 'font-size'));
  return (
    <StepArrows
      label="Text size"
      valueLabel={TEXT_SIZE_LABELS[idx] || 'Normal'}
      decreaseTitle="Smaller text"
      increaseTitle="Larger text"
      onDecrease={() => {
        const next = Math.max(0, idx - 1);
        setStyleProp(selected, 'font-size', textSizeIndexToCss(next));
        update();
      }}
      onIncrease={() => {
        const next = Math.min(TEXT_SIZE_STEPS.length - 1, idx + 1);
        setStyleProp(selected, 'font-size', textSizeIndexToCss(next));
        update();
      }}
    />
  );
}

function FontWeightField({ selected, update }) {
  return (
    <Field label="Font weight">
      <select
        className={inputClass}
        value={getStyleProp(selected, 'font-weight') || '400'}
        onChange={(e) => {
          setStyleProp(selected, 'font-weight', e.target.value);
          update();
        }}
      >
        <option value="400">Regular</option>
        <option value="500">Medium</option>
        <option value="600">Semibold</option>
        <option value="700">Bold</option>
      </select>
    </Field>
  );
}

export function TextColorField({ selected, update, label = 'Text color', fallback = '#334155' }) {
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          className="flex-1 h-9 rounded-lg border border-border cursor-pointer"
          value={toHex(getStyleProp(selected, 'color') || fallback)}
          onChange={(e) => {
            setStyleProp(selected, 'color', e.target.value);
            update();
          }}
        />
        <button
          type="button"
          onClick={() => {
            setStyleProp(selected, 'color', '');
            update();
          }}
          className="px-3 h-9 text-xs font-medium rounded-lg border border-border bg-bg-subtle hover:border-accent hover:text-accent transition-colors"
          title="Reset to default"
        >
          Clear
        </button>
      </div>
    </Field>
  );
}

export function TextAlignField({ selected, update }) {
  return (
    <Field label="Alignment">
      <select
        className={inputClass}
        value={getStyleProp(selected, 'text-align') || 'left'}
        onChange={(e) => {
          setStyleProp(selected, 'text-align', e.target.value);
          update();
        }}
      >
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
      </select>
    </Field>
  );
}

/** Everyday typography — always visible in the simple panel (not only Advanced CSS). */
export function TypographyControls({
  selected,
  update,
  showSize = true,
  showWeight = true,
  showColor = true,
  showAlign = false,
  colorFallback = '#334155',
}) {
  return (
    <>
      <FontFamilyField selected={selected} update={update} />
      {showSize && <TextSizeField selected={selected} update={update} />}
      {showWeight && <FontWeightField selected={selected} update={update} />}
      {showColor && (
        <TextColorField selected={selected} update={update} fallback={colorFallback} />
      )}
      {showAlign && <TextAlignField selected={selected} update={update} />}
    </>
  );
}

export function toHex(color) {
  if (!color || typeof color !== 'string') return '#334155';
  if (color.startsWith('#')) {
    if (color.length === 7) return color;
    if (color.length === 4) {
      const r = color[1];
      const g = color[2];
      const b = color[3];
      return `#${r}${r}${g}${g}${b}${b}`;
    }
    return '#334155';
  }
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) {
    const hex = (n) => Number(n).toString(16).padStart(2, '0');
    return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`;
  }
  return '#334155';
}

