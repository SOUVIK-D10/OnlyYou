export type ThemePresetId =
  | 'onlyyou-cobalt'
  | 'glacier-mist'
  | 'lantern-navy'
  | 'custom';

export interface CustomPalette {
  bg: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  border: string;
  glowA: string;
  glowB: string;
}

export const THEME_PRESETS: Record<Exclude<ThemePresetId, 'custom'>, CustomPalette> = {
  'onlyyou-cobalt': {
    bg: '#071124',
    surface: '#0D1B36',
    surfaceElevated: '#13264A',
    text: '#F4F7FA',
    textMuted: '#9DB4C8',
    accent: '#3B82F6',
    accentContrast: '#FFFFFF',
    border: 'rgba(96, 165, 250, 0.28)',
    glowA: 'rgba(37, 99, 235, 0.34)',
    glowB: 'rgba(14, 165, 233, 0.22)',
  },
  // Matches your uploaded aqua-sky strip (dark text tokens for high contrast)
  'glacier-mist': {
    bg: '#E8F6FC',
    surface: '#F6FCFF',
    surfaceElevated: '#FFFFFF',
    text: '#0C2436',
    textMuted: '#3E627A',
    accent: '#18A9DC',
    accentContrast: '#FFFFFF',
    border: 'rgba(14, 116, 144, 0.22)',
    glowA: 'rgba(56, 212, 242, 0.45)',
    glowB: 'rgba(125, 211, 252, 0.40)',
  },
  'lantern-navy': {
    bg: '#0A0F1A',
    surface: '#111927',
    surfaceElevated: '#192438',
    text: '#F1F5F9',
    textMuted: '#94A3B8',
    accent: '#FBBF24',
    accentContrast: '#0A0F1A',
    border: 'rgba(251, 191, 36, 0.25)',
    glowA: 'rgba(251, 191, 36, 0.14)',
    glowB: 'rgba(56, 189, 248, 0.14)',
  },
};

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return `rgba(96, 165, 250, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return hexA;
  const w = Math.max(0, Math.min(1, weightB));
  return toHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w
  );
}

function relativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  const linearize = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * linearize(rgb.r) +
    0.7152 * linearize(rgb.g) +
    0.0722 * linearize(rgb.b)
  );
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickBestInk(
  bgHex: string,
  darkInk = '#0C2436',
  lightInk = '#F4F7FA'
): string {
  return contrastRatio(bgHex, darkInk) >= contrastRatio(bgHex, lightInk)
    ? darkInk
    : lightInk;
}

export function pickMutedInk(bgHex: string): string {
  const isLight = relativeLuminance(bgHex) > 0.35;
  return isLight ? mixHex(bgHex, '#0C2436', 0.72) : mixHex(bgHex, '#E2EEF8', 0.68);
}

export function buildCustomPalette(
  base: CustomPalette,
  patch: Partial<CustomPalette>,
  options?: {
    autoContrast?: boolean;
    deriveSurfaces?: boolean;
  }
): CustomPalette {
  const autoContrast = options?.autoContrast ?? true;
  const deriveSurfaces = options?.deriveSurfaces ?? false;

  const next: CustomPalette = { ...base, ...patch };

  if (deriveSurfaces && patch.bg) {
    const isLight = relativeLuminance(patch.bg) > 0.35;
    if (!patch.surface) {
      next.surface = mixHex(patch.bg, isLight ? '#FFFFFF' : '#000000', isLight ? 0.65 : 0.25);
    }
    if (!patch.surfaceElevated) {
      next.surfaceElevated = mixHex(next.surface, isLight ? '#FFFFFF' : '#1E3A5F', 0.28);
    }
    if (!patch.border) {
      next.border = rgba(patch.accent || next.accent, isLight ? 0.24 : 0.30);
    }
    if (!patch.glowA) {
      next.glowA = rgba(next.accent || next.accent, isLight ? 0.32 : 0.30);
    }
    if (!patch.glowB) {
      next.glowB = rgba(next.surfaceElevated, isLight ? 0.28 : 0.22);
    }
  }

  if (autoContrast) {
    if ((patch.bg || patch.surface) && !patch.text) {
      const referenceSurface = patch.surface ?? next.surface ?? next.bg;
      next.text = pickBestInk(referenceSurface);
    }
    if ((patch.bg || patch.surface) && !patch.textMuted) {
      const referenceSurface = patch.surface ?? next.surface ?? next.bg;
      next.textMuted = pickMutedInk(referenceSurface);
    }
    if (patch.accent && !patch.accentContrast) {
      next.accentContrast = pickBestInk(patch.accent, '#071124', '#FFFFFF');
    }
  }

  return next;
}