import { EmulatorPlatformId, ResolvedGlyphFamily, XmbCategoryId } from '../types/xmb';

interface ButtonGlyphProps {
  button: 'confirm' | 'back' | 'options' | 'alt' | 'guide';
  family: ResolvedGlyphFamily;
  size?: number;
}

export function ControllerButtonGlyph({ button, family, size = 20 }: ButtonGlyphProps) {
  if (button === 'guide') {
    const label = family === 'playstation' ? 'PS' : family === '8bit' ? '★' : '⊞';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="10.25"
          fill="rgba(12, 18, 32, 0.85)"
          stroke="rgba(255, 255, 255, 0.45)"
          strokeWidth="1.3"
        />
        <text
          x="12"
          y="15.4"
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize={family === 'playstation' ? '8.5' : '11'}
          fontWeight="700"
          fontFamily="Outfit, sans-serif"
        >
          {label}
        </text>
      </svg>
    );
  }

  if (family === 'playstation') {
    const colorMap = {
      confirm: '#88B8FF',
      back: '#FF8A8A',
      options: '#7EE2B8',
      alt: '#F4A6D7',
    };
    const stroke = colorMap[button];

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="10.25"
          fill="rgba(10, 14, 24, 0.78)"
          stroke="rgba(255, 255, 255, 0.32)"
          strokeWidth="1.2"
        />
        {button === 'confirm' && (
          <path
            d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
        {button === 'back' && (
          <circle cx="12" cy="12" r="4.5" stroke={stroke} strokeWidth="2" />
        )}
        {button === 'options' && (
          <path
            d="M12 7.2L16.8 15.6H7.2L12 7.2Z"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
        {button === 'alt' && (
          <rect x="8" y="8" width="8" height="8" rx="1" stroke={stroke} strokeWidth="1.8" />
        )}
      </svg>
    );
  }

  if (family === '8bit') {
    const retroMap = {
      confirm: { text: 'A', color: '#FB7185', ring: '#F43F5E' },
      back: { text: 'B', color: '#FBBF24', ring: '#D97706' },
      options: { text: 'X', color: '#C4B5FD', ring: '#8B5CF6' },
      alt: { text: 'Y', color: '#93C5FD', ring: '#3B82F6' },
    };
    const { text, color, ring } = retroMap[button];

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="5"
          fill="rgba(16, 18, 28, 0.86)"
          stroke={ring}
          strokeOpacity="0.72"
          strokeWidth="1.35"
        />
        <text
          x="12"
          y="15.8"
          textAnchor="middle"
          fill={color}
          fontSize="11.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {text}
        </text>
      </svg>
    );
  }

  const labelMap = {
    confirm: { text: 'A', color: '#4ADE80' },
    back: { text: 'B', color: '#F87171' },
    options: { text: 'Y', color: '#FACC15' },
    alt: { text: 'X', color: '#60A5FA' },
  };
  const { text, color } = labelMap[button];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className="shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10.25"
        fill="rgba(10, 14, 24, 0.8)"
        stroke={color}
        strokeOpacity="0.65"
        strokeWidth="1.35"
      />
      <text
        x="12"
        y="15.8"
        textAnchor="middle"
        fill={color}
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Outfit, sans-serif"
      >
        {text}
      </text>
    </svg>
  );
}

interface XmbCategoryIconProps {
  category: XmbCategoryId;
  active: boolean;
  tint?: string;
  customIconUrl?: string;
}

/** Authentic PlayStation 3 XMB monochrome translucent category iconography (with Theme Pack icon override support) */
export function XmbCategoryIcon({
  category,
  active,
  tint = '#FFFFFF',
  customIconUrl,
}: XmbCategoryIconProps) {
  if (customIconUrl) {
    return (
      <div
        className={`h-11 w-11 overflow-hidden rounded-lg transition-opacity ${
          active ? 'opacity-100 ring-1 ring-white/50' : 'opacity-75'
        }`}
      >
        <img src={customIconUrl} alt={category} className="h-full w-full object-cover" />
      </div>
    );
  }

  const strokeOpacity = active ? 0.98 : 0.7;

  switch (category) {
    case 'settings':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <rect
            x="8"
            y="14"
            width="32"
            height="22"
            rx="4"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <path
            d="M17 14V11C17 9.89543 17.8954 9 19 9H29C30.1046 9 31 9.89543 31 11V14"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <path
            d="M8 23H40"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.75}
            strokeWidth="1.8"
          />
          <rect
            x="20"
            y="20.5"
            width="8"
            height="5"
            rx="1.5"
            fill={tint}
            fillOpacity={active ? 0.92 : 0.55}
          />
        </svg>
      );

    case 'library':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path
            d="M14.5 16H33.5C37.6421 16 40.9 19.35 41.3 23.45L42.1 31.3C42.36 33.85 40.35 36 37.8 36C36.05 36 34.48 34.96 33.8 33.35L32.1 29.4H15.9L14.2 33.35C13.52 34.96 11.95 36 10.2 36C7.65 36 5.64 33.85 5.9 31.3L6.7 23.45C7.1 19.35 10.3579 16 14.5 16Z"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M15 20.5V26.5M12 23.5H18"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="31.5" cy="21.5" r="1.5" fill={tint} fillOpacity={strokeOpacity} />
          <circle cx="35" cy="24.5" r="1.5" fill={tint} fillOpacity={strokeOpacity} />
          <circle cx="28" cy="24.5" r="1.5" fill={tint} fillOpacity={strokeOpacity} />
          <circle cx="31.5" cy="27.2" r="1.5" fill={tint} fillOpacity={strokeOpacity} />
        </svg>
      );

    case 'favorites':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path
            d="M24 9.5L28.45 18.52L38.4 19.97L31.2 26.98L32.9 36.88L24 32.2L15.1 36.88L16.8 26.98L9.6 19.97L19.55 18.52L24 9.5Z"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill={active ? tint : 'none'}
            fillOpacity={active ? 0.16 : 0}
          />
        </svg>
      );

    case 'emulators':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <rect
            x="9"
            y="10"
            width="30"
            height="28"
            rx="3.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <rect
            x="14"
            y="15"
            width="20"
            height="11"
            rx="1.5"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.85}
            strokeWidth="1.8"
          />
          <path
            d="M15 32.5H23M29 32.5H33"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'video':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <rect
            x="8"
            y="11"
            width="32"
            height="26"
            rx="3"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <path
            d="M15 11V37M33 11V37M8 18H15M8 30H15M33 18H40M33 30H40"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.8}
            strokeWidth="1.9"
          />
          <path
            d="M21.5 19.5L28.5 24L21.5 28.5V19.5Z"
            fill={tint}
            fillOpacity={active ? 0.92 : 0.65}
          />
        </svg>
      );

    case 'music':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path
            d="M19 34V14.5L36 11V30"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 20.5L36 17"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.78}
            strokeWidth="2"
          />
          <circle
            cx="15"
            cy="34"
            r="4.2"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            fill={active ? tint : 'none'}
            fillOpacity={active ? 0.18 : 0}
          />
          <circle
            cx="32"
            cy="30"
            r="4.2"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            fill={active ? tint : 'none'}
            fillOpacity={active ? 0.18 : 0}
          />
        </svg>
      );

    case 'browser':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r="14.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="6.8"
            ry="14.5"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.85}
            strokeWidth="1.9"
          />
          <path
            d="M10.5 19.5H37.5M10.5 28.5H37.5"
            stroke={tint}
            strokeOpacity={strokeOpacity * 0.85}
            strokeWidth="1.9"
          />
        </svg>
      );

    case 'apps':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <rect
            x="9.5"
            y="9.5"
            width="12"
            height="12"
            rx="2.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            fill={active ? tint : 'none'}
            fillOpacity={active ? 0.15 : 0}
          />
          <rect
            x="26.5"
            y="9.5"
            width="12"
            height="12"
            rx="2.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <rect
            x="9.5"
            y="26.5"
            width="12"
            height="12"
            rx="2.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
          />
          <rect
            x="26.5"
            y="26.5"
            width="12"
            height="12"
            rx="2.5"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.2"
            fill={active ? tint : 'none'}
            fillOpacity={active ? 0.15 : 0}
          />
        </svg>
      );

    case 'power':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path
            d="M24 9V23"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M16.2 14.3C12.7 16.9 10.5 21.1 10.5 25.8C10.5 33.25 16.55 39.3 24 39.3C31.45 39.3 37.5 33.25 37.5 25.8C37.5 21.1 35.3 16.9 31.8 14.3"
            stroke={tint}
            strokeOpacity={strokeOpacity}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

interface ConsolePlatformIconProps {
  platform: EmulatorPlatformId;
  active: boolean;
  customIconUrl?: string;
}

/**
 * Iconic controller SVG artwork for every emulated system (with custom icon override support).
 */
export function ConsolePlatformIcon({
  platform,
  active,
  customIconUrl,
}: ConsolePlatformIconProps) {
  if (customIconUrl) {
    return (
      <div
        className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border transition-all duration-150 ${
          active
            ? 'border-white/75 shadow-[0_0_18px_rgba(255,255,255,0.24)]'
            : 'border-white/20 opacity-80'
        }`}
      >
        <img src={customIconUrl} alt={platform} className="h-full w-full object-cover" />
      </div>
    );
  }

  const stroke = active ? '#FFFFFF' : 'rgba(255, 255, 255, 0.72)';
  const fill = active ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.05)';
  const detail = active ? '#E2E8F0' : 'rgba(226, 232, 240, 0.65)';

  return (
    <div
      className={`flex h-12 w-18 items-center justify-center rounded-md border transition-all duration-150 ${
        active
          ? 'border-white/55 bg-white/10 shadow-[0_0_18px_rgba(255,255,255,0.2)]'
          : 'border-white/15 bg-white/[0.03]'
      }`}
    >
      {/* PlayStation 2 — DualShock 2 Controller */}
      {platform === 'ps2' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="PS2 DualShock 2 Controller">
          <path
            d="M18 11H46C51.5 11 55.2 14.6 56.4 20.4L58.5 31.2C59.3 35.2 56.2 38.5 52.4 38.5C49.6 38.5 47.4 36.8 46.1 34.2L43 28H21L17.9 34.2C16.6 36.8 14.4 38.5 11.6 38.5C7.8 38.5 4.7 35.2 5.5 31.2L7.6 20.4C8.8 14.6 12.5 11 18 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16.5 16.5V22.5M13.5 19.5H19.5" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24.5" cy="25.8" r="3.4" stroke={stroke} strokeWidth="1.7" fill="rgba(0,0,0,0.35)" />
          <circle cx="39.5" cy="25.8" r="3.4" stroke={stroke} strokeWidth="1.7" fill="rgba(0,0,0,0.35)" />
          <rect x="28.2" y="18.2" width="2.8" height="1.4" rx="0.6" fill={detail} />
          <path d="M33.2 18L36 18.9L33.2 19.8V18Z" fill={detail} />
          <circle cx="47.5" cy="16.4" r="1.45" fill="#7EE2B8" />
          <circle cx="50.8" cy="19.5" r="1.45" fill="#FF8A8A" />
          <circle cx="47.5" cy="22.6" r="1.45" fill="#88B8FF" />
          <circle cx="44.2" cy="19.5" r="1.45" fill="#F4A6D7" />
        </svg>
      )}

      {/* PlayStation 1 — Original Digital Pad */}
      {platform === 'ps1' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="PlayStation 1 Controller">
          <path
            d="M21 14H43L48 11.5C53.2 11.5 57.5 15.8 57.5 21C57.5 23.6 56.5 26 54.8 27.7L51.8 36.2C50.9 38.4 48.2 39 46.2 37.8L41.5 29H22.5L17.8 37.8C15.8 39 13.1 38.4 12.2 36.2L9.2 27.7C7.5 26 6.5 23.6 6.5 21C6.5 15.8 10.8 11.5 16 11.5L21 14Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16 17.2V24.2M12.5 20.7H19.5" stroke={detail} strokeWidth="2.1" strokeLinecap="round" />
          <rect x="27.2" y="21" width="3.5" height="1.8" rx="0.6" fill={detail} />
          <path d="M33.2 20.6L36.8 21.9L33.2 23.2V20.6Z" fill={detail} />
          <circle cx="48" cy="17.2" r="1.5" fill={detail} />
          <circle cx="51.5" cy="20.7" r="1.5" fill={detail} />
          <circle cx="48" cy="24.2" r="1.5" fill={detail} />
          <circle cx="44.5" cy="20.7" r="1.5" fill={detail} />
        </svg>
      )}

      {/* GameCube — Horned Shell + A Button & C-Stick */}
      {platform === 'gamecube' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="GameCube Controller">
          <path
            d="M17 10.5C21.5 10.5 24 12.5 26.5 12.5H37.5C40 12.5 42.5 10.5 47 10.5C53 10.5 57.5 15 57.5 21C57.5 25 55.4 28.4 53.5 32.8C52 36.5 49.5 39 46.8 38.5C44.5 38 43.2 35.2 42.2 31.2C41.4 28.8 39 27.5 36.5 27.5H27.5C25 27.5 22.6 28.8 21.8 31.2C20.8 35.2 19.5 38 17.2 38.5C14.5 39 12 36.5 10.5 32.8C8.6 28.4 6.5 25 6.5 21C6.5 15 11 10.5 17 10.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="16.5" cy="18.5" r="3.4" stroke={stroke} strokeWidth="1.7" />
          <path d="M23.5 23.8V28.2M21.3 26H25.7" stroke={detail} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="32" cy="19.5" r="1.5" fill={detail} />
          <circle cx="46.5" cy="19" r="3.2" fill="#34D399" fillOpacity="0.85" />
          <circle cx="41.4" cy="22.4" r="1.7" fill="#FB7185" />
          <path d="M44.5 13.6C46.2 12.9 48.2 13.1 49.6 14.1" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M51.8 16.8C52.4 18.4 52.2 20.3 51.3 21.7" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="40.5" cy="26.8" r="2.2" fill="#FACC15" />
        </svg>
      )}

      {/* Nintendo 64 — Three-Prong Trident */}
      {platform === 'n64' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="Nintendo 64 Controller">
          <path
            d="M15 9.5H49C54 9.5 57.5 13.5 57.5 18.5L55 33.5C54.5 36.2 52 38 49.5 37.5C47.2 37 46 34.8 45.2 31.8L43.5 25.5H38.5L36.5 36C36 38.6 34 40 32 40C30 40 28 38.6 27.5 36L25.5 25.5H20.5L18.8 31.8C18 34.8 16.8 37 14.5 37.5C12 38 9.5 36.2 9 33.5L6.5 18.5C6.5 13.5 10 9.5 15 9.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16 15.5V21.5M13 18.5H19" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="15.2" r="1.8" fill="#EF4444" />
          <circle cx="32" cy="24.2" r="3.4" stroke={stroke} strokeWidth="1.7" fill="rgba(0,0,0,0.35)" />
          <circle cx="45.2" cy="22" r="1.8" fill="#38BDF8" />
          <circle cx="42" cy="19.6" r="1.6" fill="#4ADE80" />
          <circle cx="49.5" cy="14" r="1.2" fill="#FACC15" />
          <circle cx="52.2" cy="16.4" r="1.2" fill="#FACC15" />
          <circle cx="49.5" cy="18.8" r="1.2" fill="#FACC15" />
          <circle cx="46.8" cy="16.4" r="1.2" fill="#FACC15" />
        </svg>
      )}

      {/* Super Nintendo (SNES) — Twin-Circle Dogbone Pad */}
      {platform === 'snes' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="SNES Controller">
          <path
            d="M18 11H46C52.6 11 58 16.4 58 23C58 29.6 52.6 35 46 35C41.8 35 38.4 33 36.2 31H27.8C25.6 33 22.2 35 18 35C11.4 35 6 29.6 6 23C6 16.4 11.4 11 18 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M17.5 18.5V27.5M13 23H22" stroke={detail} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27.2 25.5L30.4 22.5M33.2 25.5L36.4 22.5" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <circle cx="46.5" cy="18.2" r="2.1" fill="#A78BFA" />
          <circle cx="51.2" cy="22.8" r="2.1" fill="#F472B6" />
          <circle cx="46.5" cy="27.4" r="2.1" fill="#818CF8" />
          <circle cx="41.8" cy="22.8" r="2.1" fill="#C4B5FD" />
        </svg>
      )}

      {/* Game Boy Advance — Wide Horizontal Handheld */}
      {platform === 'gba' && (
        <svg viewBox="0 0 64 44" className="h-9 w-14" fill="none" aria-label="Game Boy Advance">
          <path
            d="M14 11H50C54.8 11 58 14.5 58 20V25C58 30.8 54.2 34.5 48.5 34.5H15.5C9.8 34.5 6 30.8 6 25V20C6 14.5 9.2 11 14 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="21" y="14.8" width="22" height="14.5" rx="1.8" stroke={stroke} strokeWidth="1.6" fill="rgba(56, 189, 248, 0.14)" />
          <path d="M13.5 18.2V23.8M10.7 21H16.3" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <circle cx="15.8" cy="27.8" r="1.1" fill={detail} />
          <circle cx="15.8" cy="30.6" r="1.1" fill={detail} />
          <circle cx="52.2" cy="19.5" r="2.1" fill={detail} />
          <circle cx="47.4" cy="22.5" r="2.1" fill={detail} />
        </svg>
      )}
    </div>
  );
}

interface MediaServiceTileProps {
  iconKey: string;
  badge: string;
  accentColor: string;
  active: boolean;
  customIconUrl?: string;
  size?: 'sm' | 'md';
}

/** Recognizable brand app icons for Video, Music, Social, and Store apps (with custom user icon override) */
export function MediaServiceTile({
  iconKey,
  badge,
  accentColor,
  active,
  customIconUrl,
  size = 'md',
}: MediaServiceTileProps) {
  const dim = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-12 w-12 rounded-xl';
  const svgDim = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';

  if (customIconUrl) {
    return (
      <div
        className={`${dim} shrink-0 overflow-hidden border transition-all duration-150 ${
          active
            ? 'scale-105 border-white/80 shadow-[0_0_20px_rgba(255,255,255,0.28)]'
            : 'border-white/20 opacity-85'
        }`}
      >
        <img src={customIconUrl} alt={badge} className="h-full w-full object-cover" />
      </div>
    );
  }

  const ringClass = active
    ? 'scale-105 ring-1 ring-white/70 shadow-[0_6px_22px_rgba(0,0,0,0.45)]'
    : 'opacity-85 ring-1 ring-white/15';

  const renderBrandSvg = () => {
    switch (iconKey) {
      case 'youtube':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#18181B" />
            <rect x="6" y="12.5" width="36" height="23" rx="6.5" fill="#FF0000" />
            <path d="M20.5 18.8L30.2 24L20.5 29.2V18.8Z" fill="#FFFFFF" />
          </svg>
        );

      case 'netflix':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#0A0A0A" />
            <path d="M15.5 10H20.8V38H15.5V10Z" fill="#B1060F" />
            <path d="M27.2 10H32.5V38H27.2V10Z" fill="#B1060F" />
            <path d="M15.5 10H21L32.5 38H27L15.5 10Z" fill="#E50914" />
          </svg>
        );

      case 'plex':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#1F2326" />
            <path
              d="M17 10H25.2L34.2 24L25.2 38H17L26 24L17 10Z"
              fill="#E5A00D"
            />
          </svg>
        );

      case 'prime':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#001D3D" />
            <circle cx="24" cy="21" r="10.5" fill="#00A8E1" />
            <path d="M21 16.5L29 21L21 25.5V16.5Z" fill="#FFFFFF" />
            <path
              d="M13 33.5C18.5 37.5 29.5 37.5 35 33.5"
              stroke="#00A8E1"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path d="M33.2 32.2L36.2 33.3L34.6 36.2" stroke="#00A8E1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'disney':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="disneyBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#040B3C" />
                <stop offset="1" stopColor="#1449B8" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="url(#disneyBg)" />
            <path
              d="M10.5 24.5C15 14 31 12.5 37.5 20.5"
              stroke="#7DD3FC"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path d="M35.5 22V28.5M32.2 25.2H38.8" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M12.5 29.5C17.5 27.5 25.5 27.5 28.5 31.5C30 33.6 25.5 36.2 19.5 35.8C15 35.5 12.5 33.2 12.5 29.5Z"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M18 24.5V36" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );

      case 'twitch':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#9146FF" />
            <path
              d="M12 10H36V26.5L30.5 32H24.5L19.5 37V32H12V10Z"
              fill="#FFFFFF"
            />
            <path d="M14.8 12.6H33.4V25.2L29.5 29.2H23.2L19.5 32.8V29.2H14.8V12.6Z" fill="#9146FF" />
            <rect x="21.5" y="16.5" width="2.8" height="7.5" rx="0.8" fill="#FFFFFF" />
            <rect x="27.8" y="16.5" width="2.8" height="7.5" rx="0.8" fill="#FFFFFF" />
          </svg>
        );

      case 'spotify':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#121212" />
            <circle cx="24" cy="24" r="16" fill="#1DB954" />
            <path d="M15.5 19.5C21.2 17.7 28.4 18.1 33.4 21" stroke="#121212" strokeWidth="2.9" strokeLinecap="round" />
            <path d="M16.8 24.6C21.6 23.2 27.6 23.5 31.8 26" stroke="#121212" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M18.2 29.5C22.1 28.4 26.8 28.7 30.2 30.8" stroke="#121212" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );

      case 'ytmusic':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#18181B" />
            <circle cx="24" cy="24" r="15.5" fill="#FF0000" />
            <circle cx="24" cy="24" r="10.5" stroke="#FFFFFF" strokeWidth="1.9" />
            <path d="M21 19L29.5 24L21 29V19Z" fill="#FFFFFF" />
          </svg>
        );

      case 'applemusic':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="amBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FA586A" />
                <stop offset="1" stopColor="#D6002F" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="url(#amBg)" />
            <path d="M20.5 32.5V15.8L34 13V29.5" stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16.8" cy="33" r="4" fill="#FFFFFF" />
            <circle cx="30.2" cy="30" r="4" fill="#FFFFFF" />
          </svg>
        );

      case 'soundcloud':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="scBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FF7700" />
                <stop offset="1" stopColor="#FF3300" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="url(#scBg)" />
            <path d="M24 31.5H34.5C37.2 31.5 39 29.6 39 27.2C39 24.9 37.3 23.1 35 23C34.4 18.8 30.8 16 26.8 16C25.7 16 24.7 16.3 24 16.7V31.5Z" fill="#FFFFFF" />
            <rect x="19.5" y="19" width="2.4" height="12.5" rx="1.2" fill="#FFFFFF" />
            <rect x="15.2" y="21.5" width="2.4" height="10" rx="1.2" fill="#FFFFFF" />
            <rect x="11" y="24" width="2.4" height="7.5" rx="1.2" fill="#FFFFFF" />
          </svg>
        );

      case 'discord':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#5865F2" />
            <path
              d="M32.8 15.2C30.8 14.3 28.7 13.7 26.5 13.4C26.2 13.9 25.9 14.6 25.7 15.2C23.4 14.9 21.1 14.9 18.8 15.2C18.6 14.6 18.3 13.9 18 13.4C15.8 13.7 13.7 14.3 11.7 15.2C7.8 21.1 6.7 26.8 7.2 32.4C9.8 34.3 12.4 35.4 15 36.2C15.6 35.4 16.2 34.5 16.7 33.5C15.8 33.2 14.9 32.8 14.1 32.3C14.3 32.1 14.5 31.9 14.7 31.8C19.6 34.1 24.9 34.1 29.8 31.8C30 31.9 30.2 32.1 30.4 32.3C29.6 32.8 28.7 33.2 27.8 33.5C28.3 34.5 28.9 35.4 29.5 36.2C32.1 35.4 34.7 34.3 37.3 32.4C37.9 25.9 36.2 20.2 32.8 15.2Z"
              fill="#FFFFFF"
            />
            <circle cx="17.8" cy="25.2" r="2.5" fill="#5865F2" />
            <circle cx="26.7" cy="25.2" r="2.5" fill="#5865F2" />
          </svg>
        );

      case 'xbox':
      case 'xcloud':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill={iconKey === 'xcloud' ? '#0B3D1C' : '#107C10'} />
            <circle cx="24" cy="24" r="14.5" stroke="#FFFFFF" strokeWidth="2.4" fill="rgba(255,255,255,0.08)" />
            <path d="M15.2 14.8C20.5 18.2 28.4 25.4 33 33.4" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M32.8 14.8C27.5 18.2 19.6 25.4 15 33.4" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            {iconKey === 'xcloud' && (
              <circle cx="36.5" cy="36.5" r="5.5" fill="#22C55E" stroke="#0B3D1C" strokeWidth="2" />
            )}
          </svg>
        );

      case 'steam':
      case 'steam-lib':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="steamBg" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#122B4A" />
                <stop offset="1" stopColor={iconKey === 'steam' ? '#1B75BC' : '#2A475E'} />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="url(#steamBg)" />
            <circle cx="29.5" cy="18.5" r="6.8" stroke="#FFFFFF" strokeWidth="2.8" />
            <circle cx="29.5" cy="18.5" r="2.8" fill="#FFFFFF" />
            <circle cx="19" cy="31" r="4.8" stroke="#FFFFFF" strokeWidth="2.4" />
            <circle cx="19" cy="31" r="2" fill="#FFFFFF" />
            <path d="M24.2 22.8L19 26.2M10 26L16.5 29.2" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        );

      case 'hulu':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#0B1316" />
            <path d="M16 12V36M16 25C16 21.5 19 19.5 23 19.5H26.5C30 19.5 32 21.8 32 25.2V36" stroke="#1CE783" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'max':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="maxBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#002BE7" />
                <stop offset="1" stopColor="#000E54" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="url(#maxBg)" />
            <path d="M11 31V18L17.5 25L24 18V31" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="33.5" cy="24.5" r="5" stroke="#60A5FA" strokeWidth="3" />
          </svg>
        );

      case 'crunchyroll':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#F47521" />
            <circle cx="24" cy="24" r="12.5" fill="#FFFFFF" />
            <circle cx="26.5" cy="24" r="8.2" fill="#F47521" />
            <circle cx="29.5" cy="20.5" r="2.8" fill="#FFFFFF" />
          </svg>
        );

      case 'jellyfin':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="jfBg" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                <stop stopColor="#AA5CC3" />
                <stop offset="1" stopColor="#00A4DC" />
              </linearGradient>
            </defs>
            <rect width="48" height="48" rx="11" fill="#101422" />
            <path d="M24 10C18.5 10 11 25.5 12.5 31.5C14 37.5 34 37.5 35.5 31.5C37 25.5 29.5 10 24 10Z" stroke="url(#jfBg)" strokeWidth="3.4" />
            <path d="M24 19C21.5 19 18.5 26 19.2 28.5C20 31 28 31 28.8 28.5C29.5 26 26.5 19 24 19Z" fill="url(#jfBg)" />
          </svg>
        );

      case 'vlc':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#18181B" />
            <path d="M21 11H27L34 34H14L21 11Z" fill="#FF8800" />
            <path d="M18.6 19H29.4L30.8 23.5H17.2L18.6 19Z" fill="#FFFFFF" />
            <path d="M16 27.5H32L33.2 31.5H14.8L16 27.5Z" fill="#FFFFFF" />
            <rect x="11" y="34" width="26" height="3.5" rx="1.5" fill="#FF8800" />
          </svg>
        );

      case 'kodi':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#0B1E2D" />
            <path d="M24 9L38 23L24 37L10 23L24 9Z" fill="#17B2E7" />
            <path d="M24 9L17 16V30L24 37M24 23L33 14M24 23L33 32" stroke="#0B1E2D" strokeWidth="2.8" />
          </svg>
        );

      case 'tidal':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#0A0A0D" />
            <path d="M14 17L19 22L14 27L9 22L14 17Z" fill="#FFFFFF" />
            <path d="M24 17L29 22L24 27L19 22L24 17Z" fill="#FFFFFF" />
            <path d="M34 17L39 22L34 27L29 22L34 17Z" fill="#FFFFFF" />
            <path d="M24 27L29 32L24 37L19 32L24 27Z" fill="#FFFFFF" />
          </svg>
        );

      case 'amazonmusic':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#0A1B2E" />
            <path d="M18 30V16L31 13.5V27" stroke="#25D1DA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="15" cy="30" r="3.2" fill="#25D1DA" />
            <circle cx="28" cy="27" r="3.2" fill="#25D1DA" />
            <path d="M13 36C19.5 39 28.5 39 35 35.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );

      case 'deezer':
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#12091F" />
            <path d="M24 35C24 35 11 26.8 11 18.8C11 14.8 14.2 12 17.8 12C20.4 12 22.8 13.6 24 15.8C25.2 13.6 27.6 12 30.2 12C33.8 12 37 14.8 37 18.8C37 26.8 24 35 24 35Z" fill="#A238FF" />
          </svg>
        );

      case 'foobar':
      case 'musicbee':
      case 'qobuz':
      case 'stremio':
      default:
        return (
          <svg viewBox="0 0 48 48" className={svgDim} fill="none" aria-hidden="true">
            <rect width="48" height="48" rx="11" fill="#111827" />
            <rect x="2" y="2" width="44" height="44" rx="9.5" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeOpacity="0.7" strokeWidth="1.8" />
            <circle cx="24" cy="24" r="11" fill={accentColor} fillOpacity="0.88" />
            <path d="M21 18.5L30 24L21 29.5V18.5Z" fill="#0B0F1A" />
          </svg>
        );
    }
  };

  return (
    <div className={`${dim} shrink-0 overflow-hidden transition-all duration-150 ${ringClass}`}>
      {renderBrandSvg()}
    </div>
  );
}
