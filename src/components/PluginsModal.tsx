import { useState } from 'react';
import {
  Check,
  Database,
  Plus,
  Puzzle,
  Sparkles,
  Store,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { validatePluginManifestJson } from '../lib/plugins';
import { PluginCategory, ThemeConfig, XmbPluginManifest } from '../types/xmb';

interface PluginsModalProps {
  open: boolean;
  theme: ThemeConfig;
  plugins: XmbPluginManifest[];
  onTogglePlugin: (pluginId: string) => void;
  onInstallPlugin: (plugin: XmbPluginManifest) => void;
  onRemovePlugin: (pluginId: string) => void;
  onClose: () => void;
}

const SAMPLE_PLUGIN_JSON = JSON.stringify(
  {
    id: 'community-itch-io',
    name: 'itch.io Library Connector',
    version: '1.0.0',
    author: 'Community',
    category: 'storefront',
    description: 'Scans installed itch.io Butler manifests and indie titles into your Library.',
    enabled: true,
    capabilities: ['Indie manifest scan', 'Direct launch'],
  },
  null,
  2
);

export function PluginsModal({
  open,
  theme,
  plugins,
  onTogglePlugin,
  onInstallPlugin,
  onRemovePlugin,
  onClose,
}: PluginsModalProps) {
  const [filter, setFilter] = useState<'all' | PluginCategory>('all');
  const [showImporter, setShowImporter] = useState(false);
  const [jsonDraft, setJsonDraft] = useState(SAMPLE_PLUGIN_JSON);
  const [importError, setImportError] = useState('');

  if (!open) return null;

  const filtered =
    filter === 'all' ? plugins : plugins.filter((plugin) => plugin.category === filter);

  const renderCategoryIcon = (category: PluginCategory) => {
    switch (category) {
      case 'storefront':
        return <Store className="h-4 w-4 text-sky-300" />;
      case 'metadata':
        return <Database className="h-4 w-4 text-violet-300" />;
      case 'achievements':
        return <Trophy className="h-4 w-4 text-amber-300" />;
      case 'integration':
        return <Sparkles className="h-4 w-4 text-emerald-300" />;
    }
  };

  const handleInstall = () => {
    const { plugin, error } = validatePluginManifestJson(jsonDraft);
    if (!plugin) {
      setImportError(error || 'Invalid plugin JSON. Require id, name, category, and description.');
      return;
    }
    onInstallPlugin(plugin);
    setImportError('');
    setShowImporter(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Modular Plugin Manager"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-lg border border-white/15 p-7 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Puzzle className="h-5 w-5 text-sky-300" />
            <div>
              <h3 className="font-display text-xl font-semibold">Plugins & Extensions</h3>
              <p className="text-xs text-slate-300/75">
                Modular storefronts, metadata scrapers, achievement trackers & integrations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowImporter((v) => !v);
                setImportError('');
              }}
              className="flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/18 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showImporter ? 'Back to List' : 'Install Plugin JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        {!showImporter && (
          <div className="mt-4 flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
            {(
              [
                { id: 'all', label: `All (${plugins.length})` },
                { id: 'storefront', label: 'Storefronts' },
                { id: 'metadata', label: 'Metadata' },
                { id: 'achievements', label: 'Achievements' },
                { id: 'integration', label: 'Integrations' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-slate-950'
                    : 'border border-white/12 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        {showImporter ? (
          <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
            <p className="text-xs text-slate-300/80">
              Drop a plugin manifest JSON to register a new storefront connector, metadata scraper,
              or achievement tracker without modifying core pcXMB code.
            </p>
            <textarea
              value={jsonDraft}
              onChange={(e) => {
                setJsonDraft(e.target.value);
                setImportError('');
              }}
              rows={11}
              spellCheck={false}
              className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/50 p-3.5 text-xs text-slate-100 focus:border-white/50 focus:outline-none"
            />
            {importError && <p className="text-xs text-rose-300">{importError}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowImporter(false)}
                className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInstall}
                className="flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Register Plugin</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {filtered.map((plugin) => (
              <div
                key={plugin.id}
                className={`rounded-md border p-3.5 transition-colors ${
                  plugin.enabled
                    ? 'border-white/20 bg-black/35'
                    : 'border-white/8 bg-black/20 opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 shrink-0">{renderCategoryIcon(plugin.category)}</div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-white">{plugin.name}</span>
                        <span className="font-mono-tabular text-[11px] text-slate-400">
                          v{plugin.version}
                        </span>
                        <span className="text-[11px] text-slate-400">· {plugin.author}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300/80">{plugin.description}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {plugin.capabilities.map((cap) => (
                          <span
                            key={cap}
                            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!plugin.builtIn && (
                      <button
                        type="button"
                        onClick={() => onRemovePlugin(plugin.id)}
                        aria-label={`Remove ${plugin.name}`}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTogglePlugin(plugin.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        plugin.enabled
                          ? 'bg-white text-slate-950 hover:bg-slate-200'
                          : 'border border-white/20 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {plugin.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {!showImporter && (
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
            <span>
              {plugins.filter((p) => p.enabled).length} of {plugins.length} extensions active
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
