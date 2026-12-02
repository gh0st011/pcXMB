# pcXMB

A lightweight, hardware-accelerated desktop gaming console shell for **Windows** and **macOS** modeled after the classic PlayStation 3 **XrossMediaBar (XMB)**.

Built with **React**, **WebGL2**, **Tailwind CSS**, and **Tauri v2 (Rust)**, pcXMB turns your PC or Mac into a couch-friendly, 60fps living-room console with native storefront scanning, headless console emulators, streaming apps, Discord voice controls, system settings, and an authentic console Quick Menu.

---

## Features

### Authentic XMB Console Interface
- **60fps WebGL2 Wave Shader Background**: Smooth procedural translucent ribbons and floating particles that dynamically adopt the active theme or custom wallpaper.
- **Customizable Horizontal Bar**: Starts with **Favorites** on the far left, followed by **Games**, **Emulators**, **Video**, **Music**, **Settings**, **Power**, **Web Browser**, and **Apps** (Discord, Xbox/Game Pass, Steam). Rearrange any category live directly on the bar (`R` / `Square` / `X`).
- **System Status HUD**: Persistent top-bar indicators for clock, active Wi-Fi status, detected controller icon (PlayStation, Xbox, or 8BitDo silhouette) with live battery percentage, system/laptop battery, and Quick Menu shortcut.
- **Tactile Web Audio Acoustics**: Synthesized XMB navigation ticks, folder chimes, and drawer sounds.

### Multi-Storefront Library & Emulators
- **Auto-Detection Across 7 Storefronts**: Automatically scans installed libraries from **Steam**, **Epic Games**, **GOG Galaxy**, **Xbox / PC Game Pass**, **EA App**, **Ubisoft Connect**, and **Battle.net**, plus custom folders (`.exe`, `.lnk`, `.url`, macOS `.app`).
- **Uninstalled Backlog Browsing**: Browse owned-but-uninstalled titles across linked storefronts and trigger installs directly from the couch.
- **Individual Console Emulators**: Lists each console cleanly (**PlayStation 2**, **PlayStation**, **GameCube**, **Nintendo 64**, **Super Nintendo**, **Game Boy Advance**) with custom controller artwork—launching directly into RetroArch cores (`.dll` / `.dylib`), PCSX2, or Dolphin without navigating RetroArch menus.
- **Auto-Suspension & Process Monitoring**: Pauses WebGL shaders and minimizes pcXMB the moment a game starts (releasing GPU/VRAM), monitors the game across third-party DRM handoffs, and automatically restores pcXMB to the foreground when the game closes.
- **Offline-First Local Caching**: Stores your game library database and scraped **SteamGridDB** artwork locally on disk so pcXMB stays fast and works completely offline.

### Video, Music, Web Browser & Discord
- **Video & Music Columns**: Launch streaming apps (**YouTube**, **Netflix**, **Plex**, **Prime Video**, **Disney+**, **Twitch**, **Spotify**, **YouTube Music**, **Apple Music**, and more) as native Store/desktop apps or fullscreen TV web apps, browse **Local Video & Music Libraries**, or add any installed app / custom executable / URL.
- **Smart Web Browser**: Prompts you to pick your default browser (**Safari**, **Edge**, **Chrome**, **Firefox**, **Brave**, **Opera GX**, or **System Default**) on first launch and supports direct URL entry.
- **Discord Integration**: Dedicated Discord hub and Quick Menu controls for joining/leaving voice channels, toggling mic mute/deafen, managing Rich Presence, and launching the desktop client.

### Console Quick Menu & Performance Overlay
- **Hold the Middle Guide Button** (`PS` / `Xbox` / `Home`, or `Home` / `F1` / Hold `M` on keyboard) from anywhere to open the console **Quick Menu**:
  - **System Performance HUD**: Toggle FPS counter, frame-time graph, CPU/GPU usage & temperatures, VRAM/RAM usage, and power draw (`FPS Only`, `Compact`, or `Detailed`).
  - **Media Controls**: Play/pause, skip tracks, and adjust volume without leaving your game.
  - **Audio & Display Switcher**: Switch system audio outputs (TV HDMI, wireless headset, speakers, USB DAC) and display projection modes without alt-tabbing.
  - **Discord Voice Controls**, **Exit Active Game**, **Sleep / Restart / Shut Down**, and **Exit to Desktop**.

### Deep Personalization & Power-User Tools
- **Custom Icon Editor**: Hold `Triangle` / `Y` (or press `I` / right-click → *Change Custom Icon*) on any game, app, or emulator to browse your filesystem and pan, zoom, crop, and style a custom icon.
- **Quick Context Menu**: Tap `Triangle` / `Y` (or `Tab` / right-click) on any game to launch/install, favorite, change icon, re-scrape artwork, edit launch path & CLI arguments, open the install folder in Explorer/Finder, or hide it.
- **Custom Theme Packs**: Built-in **Theme Pack Studio** to create, edit, import, and export shareable `.pcxmb-theme.json` packs with custom wave shader colors, wallpapers, fonts, and sound profiles.
- **OS & Hardware Settings**: Integrated **Wi-Fi** scanning & connecting, **Bluetooth** controller management, master volume, **Boot-to-Console Mode** (start on login into borderless fullscreen), **Portable Mode** (`./pcXMB-data/` beside the app), one-click **JSON Backup & Restore**, and a **Modular Plugin Manager**.

---

## Installation

Download the latest installer for your operating system from the **[Releases](../../releases)** page:

### Windows (10 / 11, x64)
- Download **`pcXMB_*_x64-setup.exe`** (recommended) or **`pcXMB_*_x64_en-US.msi`** and run it.
- *Note on Windows SmartScreen:* Because community builds are unsigned, click **More info → Run anyway** if SmartScreen prompts on first launch.

### macOS (11+ Big Sur and newer)
- **Apple Silicon (M1 / M2 / M3 / M4):** Download **`pcXMB_*_aarch64.dmg`**
- **Intel Mac:** Download **`pcXMB_*_x86_64.dmg`**
- Open the `.dmg` and drag **pcXMB.app** into your **Applications** folder.
- *Note on macOS Gatekeeper:* Since release builds are not Apple-notarized, the first time you launch pcXMB either **Right-click → Open** on `pcXMB.app` or run:
  ```bash
  xattr -cr /Applications/pcXMB.app
  ```

---

## First-Run Setup Guide

On your first launch, pcXMB walks you through a quick 4-step setup wizard:
1. **Console Preferences**: Toggle Borderless Fullscreen, Start on Login, controller prompt family (`Auto-Detect`, `PlayStation`, `Xbox`, or `8Bit / Retro`), and your preferred Default Web Browser.
2. **Video Services**: Choose which streaming apps (YouTube, Netflix, Plex, etc.) to pin to your Video column.
3. **Music & Platform Apps**: Pick your Music apps and platform launchers (Discord, Steam, Xbox/Game Pass).
4. **Theme & Install Queue**: Choose your starting XMB wave theme and optionally trigger background package installs (`winget` on Windows / Homebrew Cask on macOS).

You can re-open the Setup Guide anytime from **Settings → System & Storage**.

---

## Controls

PlayStation (`DualSense` / `DualShock`), Xbox (`XInput`), and `8BitDo` / retro controllers work **out of the box** with zero external remappers, alongside full Keyboard & Mouse support.

| Action | PlayStation | Xbox | 8BitDo / Retro | Keyboard | Mouse |
|---|---|---|---|---|---|
| **Navigate Categories & Lists** | D-Pad / Left Stick | D-Pad / Left Stick | D-Pad / Left Stick | `Arrow Keys` / `WASD` | Hover / Click / Scroll Wheel |
| **Confirm / Open Menu / Launch** | `Cross (✕)` | `A` | `B` / `A` (auto) | `Enter` / `Space` | Left-Click |
| **Back / Close Overlay** | `Circle (○)` | `B` | `A` / `B` (auto) | `Esc` / `Backspace` | Click Backdrop / Close |
| **Options Context Menu** | Tap `Triangle (△)` | Tap `Y` | Tap `X` / `Y` | `Tab` / `O` / `Y` | Right-Click Tile |
| **Open Custom Icon Editor** | Hold `Triangle (△)` | Hold `Y` | Hold `X` / `Y` | `I` | Right-Click → Change Icon |
| **Reorder XMB Bar Icons** | `Square (□)` | `X` | `Y` / `X` | `R` | Settings → Bar Order |
| **Console Quick Menu** | Hold `PS` Button | Hold `Xbox` Button | Hold `Home` / `Star` | `Home` / `F1` / Hold `M` | Click Top-Bar Quick Menu |

> **Navigation note:** Left and Right arrows strictly move across XMB categories; use **Enter / Confirm** to open sub-menus and drawers so keyboard navigation stays fast and predictable.

---

## Custom Themes, Portable Mode & Plugins

- **Theme Packs**: Drop `.json` theme files into `./themes/` (or import via **Settings → Theme & Appearance → Theme Pack Studio**). Built-in examples live in [`/themes`](./themes).
- **SteamGridDB Artwork**: Add a free API key under **Settings → Library & Scanning → SteamGridDB API Key** to automatically fetch and cache high-res heroes, covers, logos, and icons.
- **Portable Mode**: Enable **Settings → System & Storage → Portable Mode & Backup** to store settings, library cache, and themes inside `./pcXMB-data/` right beside `pcxmb.exe` (Windows) or `pcXMB.app` (macOS) for easy USB or new-PC migration.
- **Modular Plugins**: Enable, disable, or register custom storefront/metadata/achievement plugins under **Settings → System & Storage → Plugins & Extensions**.

---

## Development & Building from Source

### Run the Web Preview (Browser)
```bash
npm install
npm run dev
```
Open `http://localhost:3000` to preview and test the UI in any browser.

### Build Native Desktop Installers (Windows & macOS)
See **[PACKAGING.md](./PACKAGING.md)** for full local build prerequisites (Rust, Visual Studio Build Tools / Xcode CLI) and automated **GitHub Actions** release instructions.

Quick local build:
```bash
npm install
npm install --no-save @tauri-apps/cli@^2
npx tauri icon src-tauri/app-icon.png
npm run tauri:build
```

### Automated Cloud Releases (GitHub Actions)
This repository includes `.github/workflows/build-desktop.yml`, which automatically builds:
- Windows x64 (`.exe` NSIS & `.msi`)
- macOS Apple Silicon (`aarch64` `.dmg` / `.app`)
- macOS Intel (`x86_64` `.dmg` / `.app`)

Trigger a build anytime from the **Actions** tab → **Build Desktop Installers (Windows & macOS)** → **Run workflow**, or by pushing a version tag (`git tag v1.0.0 && git push origin v1.0.0`).
