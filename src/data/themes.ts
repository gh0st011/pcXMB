import { ThemeConfig } from '../types/xmb';

export const BUILTIN_THEMES: ThemeConfig[] = [
  {
    id: 'ps3-classic-blue',
    name: 'PS3 Classic Blue',
    description:
      'Signature deep sapphire horizon with luminous translucent silk ribbons and subtle drifting sparkles.',
    waveColors: {
      bgDeep: '#030D24',
      bgMid: '#0B357A',
      bgHorizon: '#1B5FB8',
      ribbonPrimary: '#89C9FF',
      ribbonSecondary: '#E2F2FF',
      sparkleTint: '#D8EEFF',
    },
    ribbonSpeed: 1.0,
    sparkleDensity: 1.0,
    backgroundMediaUrl: '',
    fontFamily: 'Plus Jakarta Sans',
    soundProfile: 'classic',
    iconTint: '#FFFFFF',
    accentColor: '#7CC4FF',
    panelBg: 'rgba(5, 16, 40, 0.82)',
  },
  {
    id: 'midnight-stealth',
    name: 'Midnight Stealth',
    description:
      'Obsidian carbon canvas with smoked platinum silk ribbons and restrained charcoal contrast.',
    waveColors: {
      bgDeep: '#050609',
      bgMid: '#11151E',
      bgHorizon: '#222A38',
      ribbonPrimary: '#94A3B8',
      ribbonSecondary: '#E2E8F0',
      sparkleTint: '#CBD5E1',
    },
    ribbonSpeed: 0.82,
    sparkleDensity: 0.65,
    backgroundMediaUrl: '',
    fontFamily: 'Plus Jakarta Sans',
    soundProfile: 'stealth',
    iconTint: '#F1F5F9',
    accentColor: '#CBD5E1',
    panelBg: 'rgba(9, 11, 16, 0.88)',
  },
  {
    id: 'crimson-wave',
    name: 'Crimson Wave',
    description:
      'Deep oxblood twilight with ruby-rose translucent waves and warm drifting ember sparkles.',
    waveColors: {
      bgDeep: '#140307',
      bgMid: '#450B18',
      bgHorizon: '#7A162D',
      ribbonPrimary: '#FB7185',
      ribbonSecondary: '#FFE4E6',
      sparkleTint: '#FECDD3',
    },
    ribbonSpeed: 1.12,
    sparkleDensity: 0.9,
    backgroundMediaUrl: '',
    fontFamily: 'Plus Jakarta Sans',
    soundProfile: 'crimson',
    iconTint: '#FFF1F2',
    accentColor: '#FB7185',
    panelBg: 'rgba(24, 5, 10, 0.85)',
  },
  {
    id: 'galactic-hyperspace',
    name: 'Galactic Hyperspace',
    description:
      'Star Wars–inspired hyperspace jump & lightspeed starfield warp tunnel with kyber-cyan streaks and crawl-gold accents.',
    backgroundEffect: 'hyperspace',
    waveColors: {
      bgDeep: '#020308',
      bgMid: '#07142C',
      bgHorizon: '#123A78',
      ribbonPrimary: '#38BDF8',
      ribbonSecondary: '#FFE81F',
      sparkleTint: '#E0F2FE',
    },
    ribbonSpeed: 1.0,
    sparkleDensity: 1.35,
    backgroundMediaUrl: '',
    fontFamily: 'Plus Jakarta Sans',
    soundProfile: 'stealth',
    iconTint: '#FEF9C3',
    accentColor: '#FFE81F',
    panelBg: 'rgba(4, 7, 16, 0.88)',
  },
];

export function validateThemeJson(raw: string): { theme?: ThemeConfig; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Theme file must be a valid JSON object.' };
    }
    if (!parsed.id || !parsed.name || !parsed.waveColors) {
      return { error: 'Theme JSON requires id, name, and waveColors fields.' };
    }
    const base = BUILTIN_THEMES[0];
    const theme: ThemeConfig = {
      id: String(parsed.id).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
      name: String(parsed.name).trim(),
      description: String(parsed.description || 'Custom user theme pack'),
      author: parsed.author ? String(parsed.author).trim() : 'Community Pack',
      version: parsed.version ? String(parsed.version).trim() : '1.0.0',
      waveColors: {
        bgDeep: parsed.waveColors.bgDeep || base.waveColors.bgDeep,
        bgMid: parsed.waveColors.bgMid || base.waveColors.bgMid,
        bgHorizon: parsed.waveColors.bgHorizon || base.waveColors.bgHorizon,
        ribbonPrimary: parsed.waveColors.ribbonPrimary || base.waveColors.ribbonPrimary,
        ribbonSecondary: parsed.waveColors.ribbonSecondary || base.waveColors.ribbonSecondary,
        sparkleTint: parsed.waveColors.sparkleTint || base.waveColors.sparkleTint,
      },
      backgroundEffect: parsed.backgroundEffect === 'hyperspace' ? 'hyperspace' : 'waves',
      ribbonSpeed: typeof parsed.ribbonSpeed === 'number' ? parsed.ribbonSpeed : 1.0,
      sparkleDensity: typeof parsed.sparkleDensity === 'number' ? parsed.sparkleDensity : 0.85,
      backgroundMediaUrl: parsed.backgroundMediaUrl || '',
      wallpaperOpacity: typeof parsed.wallpaperOpacity === 'number' ? parsed.wallpaperOpacity : 0.35,
      categoryIconOverrides: parsed.categoryIconOverrides || undefined,
      fontFamily: parsed.fontFamily || 'Plus Jakarta Sans',
      soundProfile:
        parsed.soundProfile === 'stealth' || parsed.soundProfile === 'crimson'
          ? parsed.soundProfile
          : 'classic',
      iconTint: parsed.iconTint || '#FFFFFF',
      accentColor: parsed.accentColor || '#7CC4FF',
      panelBg: parsed.panelBg || 'rgba(5, 16, 40, 0.84)',
    };
    return { theme };
  } catch {
    return { error: 'Invalid JSON syntax. Please check braces and quotes.' };
  }
}
