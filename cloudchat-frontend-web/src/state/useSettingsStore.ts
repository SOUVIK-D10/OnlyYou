import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  THEME_PRESETS,
  type CustomPalette,
  type ThemePresetId,
} from '../themes/palettes';

export type { CustomPalette, ThemePresetId } from '../themes/palettes';
export { THEME_PRESETS } from '../themes/palettes';

export function applyOnlyYouTheme(
  themeId: ThemePresetId,
  customPalette: CustomPalette
) {
  if (typeof document === 'undefined') return;

  const palette =
    themeId === 'custom' ? customPalette : THEME_PRESETS[themeId];

  const root = document.documentElement;
  root.dataset.onlyyouTheme = themeId;
  root.style.setProperty('--oy-bg', palette.bg);
  root.style.setProperty('--oy-surface', palette.surface);
  root.style.setProperty('--oy-surface-elevated', palette.surfaceElevated);
  root.style.setProperty('--oy-text', palette.text);
  root.style.setProperty('--oy-text-muted', palette.textMuted);
  root.style.setProperty('--oy-accent', palette.accent);
  root.style.setProperty('--oy-accent-contrast', palette.accentContrast);
  root.style.setProperty('--oy-border', palette.border);
  root.style.setProperty('--oy-glow-a', palette.glowA);
  root.style.setProperty('--oy-glow-b', palette.glowB);
}

interface SettingsState {
  isClassicLayout: boolean;
  themeId: ThemePresetId;
  customPalette: CustomPalette;
  toggleLayout: () => void;
  setLayout: (isClassic: boolean) => void;
  setThemeId: (themeId: ThemePresetId) => void;
  updateCustomPalette: (patch: Partial<CustomPalette>) => void;
  resetCustomPalette: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      isClassicLayout: true,
      themeId: 'onlyyou-cobalt',
      customPalette: { ...THEME_PRESETS['onlyyou-cobalt'] },

      toggleLayout: () =>
        set((state) => ({ isClassicLayout: !state.isClassicLayout })),
      setLayout: (isClassic) => set({ isClassicLayout: isClassic }),

      setThemeId: (themeId) => {
        const nextPalette =
          themeId === 'custom' ? get().customPalette : THEME_PRESETS[themeId];
        applyOnlyYouTheme(themeId, nextPalette);
        set({ themeId });
      },

      updateCustomPalette: (patch) =>
        set((state) => {
          const customPalette = { ...state.customPalette, ...patch };
          applyOnlyYouTheme('custom', customPalette);
          return { themeId: 'custom', customPalette };
        }),

      resetCustomPalette: () => {
        const base = { ...THEME_PRESETS['onlyyou-cobalt'] };
        applyOnlyYouTheme('onlyyou-cobalt', base);
        set({ themeId: 'onlyyou-cobalt', customPalette: base });
      },
    }),
    {
      name: 'onlyyou-settings-storage',
      merge: (persistedState, currentState) => {
        const persisted =
          (persistedState as Partial<SettingsState> | undefined) ?? {};
        const customPalette = {
          ...currentState.customPalette,
          ...(persisted.customPalette ?? {}),
        };
        return {
          ...currentState,
          ...persisted,
          customPalette,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyOnlyYouTheme(state.themeId, state.customPalette);
        }
      },
    }
  )
);