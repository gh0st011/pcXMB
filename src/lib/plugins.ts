import { PluginCategory, StorefrontPlatformId, XmbPluginManifest } from '../types/xmb';

export const BUILTIN_PLUGINS: XmbPluginManifest[] = [
  {
    id: 'storefront-steam',
    name: 'Steam Library Connector',
    version: '2.4.0',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Parses libraryfolders.vdf, appmanifest_*.acf & owned backlog titles.',
    enabled: true,
    builtIn: true,
    storefrontId: 'steam',
    capabilities: ['Auto-Scan', 'Uninstalled Backlog', 'Protocol Launch'],
  },
  {
    id: 'storefront-epic',
    name: 'Epic Games Store Provider',
    version: '2.1.0',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Reads EpicGamesLauncher Manifests (.item) with silent launch URIs.',
    enabled: true,
    builtIn: true,
    storefrontId: 'epic',
    capabilities: ['Auto-Scan', 'DRM Process Handoff'],
  },
  {
    id: 'storefront-gog',
    name: 'GOG Galaxy Provider',
    version: '1.8.0',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Detects DRM-free GOG installs from Windows Registry & Galaxy DB.',
    enabled: true,
    builtIn: true,
    storefrontId: 'gog',
    capabilities: ['Auto-Scan', 'Uninstalled Backlog', 'DRM-Free Direct Launch'],
  },
  {
    id: 'storefront-xbox',
    name: 'Xbox & PC Game Pass Provider',
    version: '1.9.2',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Indexes XboxGames UWP Appx packages and Game Pass install queue.',
    enabled: true,
    builtIn: true,
    storefrontId: 'xbox',
    capabilities: ['Auto-Scan', 'Store Install Queue', 'AUMID Launch'],
  },
  {
    id: 'storefront-ea',
    name: 'EA App Provider',
    version: '1.5.0',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Scans EA Games installations & tracks EA Desktop child processes.',
    enabled: true,
    builtIn: true,
    storefrontId: 'ea',
    capabilities: ['Auto-Scan', 'Child Process Monitor'],
  },
  {
    id: 'storefront-ubisoft',
    name: 'Ubisoft Connect Provider',
    version: '1.4.1',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Reads Ubisoft Launcher registry installs & uplay:// install/launch links.',
    enabled: true,
    builtIn: true,
    storefrontId: 'ubisoft',
    capabilities: ['Auto-Scan', 'Uninstalled Backlog', 'uplay:// Protocol'],
  },
  {
    id: 'storefront-battlenet',
    name: 'Battle.net Provider',
    version: '1.6.0',
    author: 'pcXMB Core',
    category: 'storefront',
    description: 'Detects Battle.net Agent products and launches via battlenet:// URIs.',
    enabled: true,
    builtIn: true,
    storefrontId: 'battlenet',
    capabilities: ['Auto-Scan', 'Agent Process Tracking'],
  },
  {
    id: 'metadata-steamgriddb',
    name: 'SteamGridDB v2 Artwork Provider',
    version: '2.0.0',
    author: 'pcXMB Core',
    category: 'metadata',
    description: 'Scrapes high-res hero backdrops, logos, covers & icons into local cache.',
    enabled: true,
    builtIn: true,
    capabilities: ['Hero Backdrops', 'Transparent Logos', 'Offline Cache'],
    configEndpoint: 'https://www.steamgriddb.com/api/v2',
  },
  {
    id: 'achievements-unified',
    name: 'Unified Achievements & RetroAchievements',
    version: '1.2.0',
    author: 'pcXMB Community',
    category: 'achievements',
    description: 'Tracks Steam, Xbox, GOG & RetroAchievements progress on game hover.',
    enabled: true,
    builtIn: true,
    capabilities: ['Hover Progress Badge', 'Offline Trophy Sync'],
  },
  {
    id: 'integration-discord',
    name: 'Discord Rich Presence & Voice',
    version: '1.4.0',
    author: 'pcXMB Core',
    category: 'integration',
    description: 'Bridges Quick Menu voice controls and live game Rich Presence status.',
    enabled: true,
    builtIn: true,
    capabilities: ['Quick Menu Voice', 'Rich Presence'],
  },
];

export function mergeWithBuiltinPlugins(stored: XmbPluginManifest[]): XmbPluginManifest[] {
  const map = new Map<string, XmbPluginManifest>();
  for (const builtin of BUILTIN_PLUGINS) {
    map.set(builtin.id, builtin);
  }
  for (const item of stored) {
    if (!item || typeof item.id !== 'string') continue;
    const existing = map.get(item.id);
    if (existing) {
      map.set(item.id, { ...existing, enabled: Boolean(item.enabled) });
    } else {
      map.set(item.id, { ...item, builtIn: false });
    }
  }
  return Array.from(map.values());
}

export function validatePluginManifestJson(
  raw: string
): { plugin?: XmbPluginManifest; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<XmbPluginManifest>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'Manifest must be a JSON object.' };
    }
    if (!parsed.id || !parsed.name || !parsed.description) {
      return { error: 'Manifest requires "id", "name", and "description" fields.' };
    }
    const validCategories: PluginCategory[] = [
      'storefront',
      'metadata',
      'achievements',
      'integration',
    ];
    const category: PluginCategory = validCategories.includes(parsed.category as PluginCategory)
      ? (parsed.category as PluginCategory)
      : 'integration';

    const plugin: XmbPluginManifest = {
      id: String(parsed.id)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-'),
      name: String(parsed.name).trim(),
      version: String(parsed.version || '1.0.0').trim(),
      author: String(parsed.author || 'Community').trim(),
      category,
      description: String(parsed.description).trim(),
      enabled: parsed.enabled !== false,
      builtIn: false,
      storefrontId: parsed.storefrontId as StorefrontPlatformId | undefined,
      capabilities: Array.isArray(parsed.capabilities)
        ? parsed.capabilities.map(String).slice(0, 6)
        : ['Custom Extension'],
      configEndpoint: parsed.configEndpoint ? String(parsed.configEndpoint) : undefined,
    };
    return { plugin };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid JSON syntax.' };
  }
}

export function isStorefrontEnabledByPlugins(
  plugins: XmbPluginManifest[],
  platform: StorefrontPlatformId
): boolean {
  if (platform === 'standalone') return true;
  const provider = plugins.find((p) => p.category === 'storefront' && p.storefrontId === platform);
  return provider ? provider.enabled : true;
}
