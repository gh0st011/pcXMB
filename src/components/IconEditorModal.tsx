import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Move,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  ControllerIconStyle,
  EmulatorIconType,
  EmulatorPlatformId,
  ResolvedGlyphFamily,
  ThemeConfig,
  XmbCategoryId,
} from '../types/xmb';
import { ConsolePlatformIcon, MediaServiceTile, XmbCategoryIcon } from './Glyphs';

type CropShape = 'rounded' | 'circle' | 'square';

interface IconEditorModalProps {
  targetId: string;
  targetTitle: string;
  defaultPreviewType: 'game' | 'app' | 'emulator' | 'category';
  iconKey?: string;
  accentColor?: string;
  platform?: EmulatorPlatformId;
  category?: XmbCategoryId;
  existingCustomUrl?: string;
  controllerIconStyle?: ControllerIconStyle;
  emulatorIconType?: EmulatorIconType;
  controllerFamily?: ResolvedGlyphFamily;
  theme: ThemeConfig;
  onSaveIcon: (targetId: string, dataUrl: string) => void;
  onResetIcon: (targetId: string) => void;
  onClose: () => void;
}

const BG_PRESETS = [
  { label: 'Transparent', value: 'transparent' },
  { label: 'Obsidian', value: '#0B1120' },
  { label: 'Deep Navy', value: '#0E2448' },
  { label: 'Charcoal', value: '#18181B' },
  { label: 'Pure White', value: '#FFFFFF' },
];

export function IconEditorModal({
  targetId,
  targetTitle,
  defaultPreviewType,
  iconKey,
  accentColor,
  platform,
  category,
  existingCustomUrl,
  controllerIconStyle = 'solid',
  emulatorIconType = 'controller',
  controllerFamily = 'playstation',
  theme,
  onSaveIcon,
  onResetIcon,
  onClose,
}: IconEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string | null>(existingCustomUrl ?? null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [shape, setShape] = useState<CropShape>('rounded');
  const [bgFill, setBgFill] = useState<string>('#0B1120');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(existingCustomUrl ?? null);

  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Load selected image file into HTMLImageElement
  useEffect(() => {
    if (!sourceUrl) {
      setLoadedImage(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedImage(img);
    img.src = sourceUrl;
  }, [sourceUrl]);

  // Render transformed icon onto 256x256 export canvas
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 256;
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    // Clip to chosen shape
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      const r = 46;
      ctx.moveTo(r, 0);
      ctx.lineTo(size - r, 0);
      ctx.quadraticCurveTo(size, 0, size, r);
      ctx.lineTo(size, size - r);
      ctx.quadraticCurveTo(size, size, size - r, size);
      ctx.lineTo(r, size);
      ctx.quadraticCurveTo(0, size, 0, size - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
    } else {
      ctx.rect(0, 0, size, size);
    }
    ctx.closePath();
    ctx.clip();

    if (bgFill !== 'transparent') {
      ctx.fillStyle = bgFill;
      ctx.fillRect(0, 0, size, size);
    }

    if (loadedImage) {
      const baseScale = Math.max(size / loadedImage.width, size / loadedImage.height);
      const drawW = loadedImage.width * baseScale * zoom;
      const drawH = loadedImage.height * baseScale * zoom;

      ctx.translate(size / 2 + offsetX, size / 2 + offsetY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(loadedImage, -drawW / 2, -drawH / 2, drawW, drawH);
    }

    ctx.restore();

    if (loadedImage) {
      try {
        setPreviewDataUrl(canvas.toDataURL('image/png'));
      } catch {
        // Ignore tainted canvas errors
      }
    }
  }, [bgFill, loadedImage, offsetX, offsetY, rotation, shape, zoom]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setZoom(1.0);
        setRotation(0);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffsetX(Math.max(-180, Math.min(180, dragRef.current.origX + dx)));
    setOffsetY(Math.max(-180, Math.min(180, dragRef.current.origY + dy)));
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Custom Icon Editor"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-lg border border-white/15 p-7 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-wider text-slate-300/75 uppercase">
              Icon Editor · Hold Triangle / Y
            </p>
            <h3 className="font-display mt-0.5 text-2xl font-semibold text-white">
              Customize Icon — {targetTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-300/80">
              Browse any PNG, JPG, SVG, or WebP from your computer, then drag, resize, and crop it
              for the XMB bar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Icon Editor"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[260px_1fr]">
          {/* Left: Interactive Crop Canvas + Live XMB Preview */}
          <div className="flex flex-col items-center">
            <div className="relative flex h-[256px] w-[256px] items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-[radial-gradient(#ffffff18_1px,transparent_1px)] [background-size:14px_14px]">
              <canvas
                ref={canvasRef}
                width={256}
                height={256}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`h-full w-full touch-none ${
                  loadedImage ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
              />
              {!loadedImage && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/55 px-4 text-center transition-colors hover:bg-black/40"
                >
                  <ImagePlus className="h-8 w-8 text-sky-300" />
                  <span className="text-sm font-medium text-white">Browse Filesystem</span>
                  <span className="text-[11px] text-slate-300/80">
                    Select PNG, JPG, SVG, or WebP icon
                  </span>
                </button>
              )}
              {loadedImage && (
                <div className="pointer-events-none absolute inset-0 border border-white/15">
                  <div className="absolute top-1/2 right-0 left-0 h-px bg-white/15" />
                  <div className="absolute top-0 bottom-0 left-1/2 w-px bg-white/15" />
                </div>
              )}
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-300/75">
              <Move className="h-3 w-3" />
              <span>Drag image to reposition inside frame</span>
            </div>

            {/* Live XMB Row Scale Preview */}
            <div className="mt-4 flex w-full items-center gap-3.5 rounded-md border border-white/10 bg-black/35 px-3.5 py-2.5">
              {previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt="XMB Preview"
                  className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-white/50"
                />
              ) : defaultPreviewType === 'emulator' && platform ? (
                <ConsolePlatformIcon
                  platform={platform}
                  active
                  iconStyle={controllerIconStyle}
                  iconType={emulatorIconType}
                />
              ) : defaultPreviewType === 'category' && category ? (
                <XmbCategoryIcon
                  category={category}
                  active
                  controllerIconStyle={controllerIconStyle}
                  controllerFamily={controllerFamily}
                />
              ) : (
                <MediaServiceTile
                  iconKey={iconKey || 'default'}
                  badge={targetTitle.slice(0, 3).toUpperCase()}
                  accentColor={accentColor || '#60A5FA'}
                  active
                />
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{targetTitle}</div>
                <div className="text-[11px] text-slate-300/70">Live XMB bar scale preview</div>
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>{loadedImage ? 'Choose Different Image…' : 'Browse Image File…'}</span>
                </button>
                {loadedImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1.0);
                      setRotation(0);
                      setOffsetX(0);
                      setOffsetY(0);
                    }}
                    title="Reset transform"
                    className="rounded-md border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/10"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Zoom Slider */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <ZoomIn className="h-3.5 w-3.5 text-slate-300" />
                    Resize / Zoom
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={3}
                  step={0.02}
                  value={zoom}
                  disabled={!loadedImage}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 disabled:opacity-40"
                />
              </div>

              {/* Rotation Slider */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <RotateCw className="h-3.5 w-3.5 text-slate-300" />
                    Rotate
                  </span>
                  <span className="font-mono-tabular text-slate-300">{rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  disabled={!loadedImage}
                  onChange={(e) => setRotation(parseInt(e.target.value, 10))}
                  className="w-full accent-sky-400 disabled:opacity-40"
                />
              </div>

              {/* Fine Nudge Position */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-200">Position Nudge</span>
                  <span className="font-mono-tabular text-slate-300">
                    X {Math.round(offsetX)} · Y {Math.round(offsetY)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    disabled={!loadedImage}
                    onClick={() => setOffsetX((x) => Math.max(-180, x - 8))}
                    className="rounded border border-white/15 bg-black/30 py-1.5 text-xs hover:bg-white/10 disabled:opacity-40"
                  >
                    ← Left
                  </button>
                  <button
                    type="button"
                    disabled={!loadedImage}
                    onClick={() => setOffsetX((x) => Math.min(180, x + 8))}
                    className="rounded border border-white/15 bg-black/30 py-1.5 text-xs hover:bg-white/10 disabled:opacity-40"
                  >
                    Right →
                  </button>
                  <button
                    type="button"
                    disabled={!loadedImage}
                    onClick={() => setOffsetY((y) => Math.max(-180, y - 8))}
                    className="rounded border border-white/15 bg-black/30 py-1.5 text-xs hover:bg-white/10 disabled:opacity-40"
                  >
                    ↑ Up
                  </button>
                  <button
                    type="button"
                    disabled={!loadedImage}
                    onClick={() => setOffsetY((y) => Math.min(180, y + 8))}
                    className="rounded border border-white/15 bg-black/30 py-1.5 text-xs hover:bg-white/10 disabled:opacity-40"
                  >
                    Down ↓
                  </button>
                </div>
              </div>

              {/* Frame Mask Shape */}
              <div>
                <div className="mb-1.5 text-xs text-slate-200">Icon Frame Shape</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'rounded', label: 'Rounded' },
                      { id: 'circle', label: 'Circle' },
                      { id: 'square', label: 'Square' },
                    ] as { id: CropShape; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setShape(opt.id)}
                      className={`rounded-md border py-1.5 text-xs font-medium transition-colors ${
                        shape === opt.id
                          ? 'border-white/55 bg-white/18 text-white'
                          : 'border-white/12 bg-black/30 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Fill */}
              <div>
                <div className="mb-1.5 text-xs text-slate-200">Canvas Backdrop</div>
                <div className="flex items-center gap-2">
                  {BG_PRESETS.map((bg) => (
                    <button
                      key={bg.value}
                      type="button"
                      title={bg.label}
                      onClick={() => setBgFill(bg.value)}
                      className={`h-7 w-7 rounded-md border transition-transform ${
                        bgFill === bg.value
                          ? 'scale-110 border-white ring-1 ring-white/60'
                          : 'border-white/25 hover:scale-105'
                      }`}
                      style={{
                        background:
                          bg.value === 'transparent'
                            ? 'repeating-conic-gradient(#475569 0% 25%, #1e293b 0% 50%) 50% / 10px 10px'
                            : bg.value,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              {existingCustomUrl ? (
                <button
                  type="button"
                  onClick={() => onResetIcon(targetId)}
                  className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Restore Default</span>
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">Saved locally at 256×256 PNG</span>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!previewDataUrl}
                  onClick={() => {
                    if (previewDataUrl) onSaveIcon(targetId, previewDataUrl);
                  }}
                  className="flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Apply Icon</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
