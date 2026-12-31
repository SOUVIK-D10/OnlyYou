import React from 'react';
import { Check, RotateCcw, Palette } from 'lucide-react';

import { useSettingsStore } from '../state/useSettingsStore';

import {
  THEME_PRESETS,
  buildCustomPalette,
  type ThemePresetId,
} from '../themes/palettes';

const THEMES: {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  description: string;
}[] = [
  {
    id: 'onlyyou-cobalt',
    name: 'OnlyYou Cobalt',
    description: 'Clarity, trust & depth',
  },
  {
    id: 'glacier-mist',
    name: 'Glacier Mist',
    description: 'Calm, clarity & renewal',
  },
  {
    id: 'lantern-navy',
    name: 'Lantern Navy',
    description: 'Warmth in the darkness',
  },
];

const COLOR_FIELDS = [
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'accent', label: 'Accent' },
] as const;

const ThemeSettingsDropdown: React.FC = () => {
  const {
    themeId,
    customPalette,
    setThemeId,
    updateCustomPalette,
    resetCustomPalette,
  } = useSettingsStore();

  // ==========================================
  // Custom Color Handler
  // ==========================================

  const changeColor = (
    key: 'bg' | 'surface' | 'accent',
    value: string
  ) => {
    const next = buildCustomPalette(
      customPalette,
      { [key]: value },
      {
        autoContrast: true,
        deriveSurfaces: true,
      }
    );

    updateCustomPalette(next);

    // Automatically activate the custom theme.
    setThemeId('custom');
  };

  // ==========================================
  // Reset Custom Palette
  // ==========================================

  const handleReset = () => {
    resetCustomPalette();
    setThemeId('onlyyou-cobalt');
  };

  return (
    <div className="flex flex-col gap-3">

      {/* Preset Themes */}

      {THEMES.map(({ id, name, description }) => {
        const palette = THEME_PRESETS[id];
        const selected = themeId === id;

        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => setThemeId(id)}
            className={`
              flex w-full items-center gap-3
              rounded-2xl border p-3 text-left
              transition-all duration-200
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[var(--oy-accent)]
              ${
                selected
                  ? 'border-[var(--oy-accent)] bg-[var(--oy-surface-elevated)]'
                  : 'border-[var(--oy-border)] hover:bg-[var(--oy-surface-elevated)]'
              }
            `}
          >
            {/* Theme Preview */}

            <div
              className="
                relative h-12 w-12 shrink-0
                overflow-hidden rounded-xl border
              "
              style={{
                backgroundColor: palette.bg,
                borderColor: palette.border,
              }}
            >
              <div
                className="
                  absolute inset-x-1.5 top-1.5
                  h-3 rounded-md
                "
                style={{
                  backgroundColor: palette.surface,
                }}
              />

              <div
                className="
                  absolute bottom-1.5 right-1.5
                  h-4 w-5 rounded-md
                "
                style={{
                  backgroundColor: palette.accent,
                }}
              />

              <div
                className="
                  absolute bottom-2 left-1.5
                  h-2 w-3 rounded-sm
                "
                style={{
                  backgroundColor: palette.surfaceElevated,
                }}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--oy-text)]">
                {name}
              </p>

              <p className="text-xs text-[var(--oy-text-muted)]">
                {description}
              </p>
            </div>

            {selected && (
              <Check
                size={18}
                className="shrink-0 text-[var(--oy-accent)]"
              />
            )}
          </button>
        );
      })}

      {/* Custom Theme */}

      <div
        className={`
          rounded-2xl border p-4
          transition-colors duration-200
          ${
            themeId === 'custom'
              ? 'border-[var(--oy-accent)]'
              : 'border-[var(--oy-border)]'
          }
        `}
      >
        <button
          type="button"
          aria-pressed={themeId === 'custom'}
          onClick={() => setThemeId('custom')}
          className="
            flex w-full items-center justify-between
            text-sm font-semibold text-[var(--oy-text)]
          "
        >
          <span className="flex items-center gap-2">
            <Palette
              size={18}
              className="text-[var(--oy-accent)]"
            />

            Custom palette
          </span>

          {themeId === 'custom' && (
            <Check
              size={18}
              className="text-[var(--oy-accent)]"
            />
          )}
        </button>

        <p className="mt-1 text-xs text-[var(--oy-text-muted)]">
          Create your own OnlyYou theme.
        </p>

        {/* Color Pickers */}

        <div className="mt-4 grid grid-cols-3 gap-3">
          {COLOR_FIELDS.map(({ key, label }) => (
            <label
              key={key}
              className="
                flex min-w-0 flex-col items-center gap-2
                text-xs text-[var(--oy-text-muted)]
              "
            >
              <input
                type="color"
                value={customPalette[key]}
                onChange={(e) =>
                  changeColor(key, e.target.value)
                }
                className="
                  h-10 w-full cursor-pointer
                  rounded-lg border border-[var(--oy-border)]
                  bg-transparent
                "
              />

              <span>{label}</span>

              <span className="font-mono text-[10px]">
                {customPalette[key].toUpperCase()}
              </span>
            </label>
          ))}
        </div>

        {/* Reset */}

        <button
          type="button"
          onClick={handleReset}
          className="
            mt-4 flex items-center gap-2
            text-xs text-[var(--oy-text-muted)]
            transition-colors
            hover:text-[var(--oy-accent)]
          "
        >
          <RotateCcw size={14} />
          Reset to Cobalt
        </button>
      </div>
    </div>
  );
};

export default ThemeSettingsDropdown;