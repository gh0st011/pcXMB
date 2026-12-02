# Packaging pcXMB for Windows & macOS

pcXMB uses **Tauri v2** so the same React + WebGL2 frontend and Rust backend compile into lightweight, native installers for **Windows 10/11** and **macOS 11+ (Apple Silicon & Intel)**.

---

## Option 1: Automatic Cloud Builds via GitHub Actions (Recommended)

Because Tauri compiles native binaries on each target OS, pushing this repo to GitHub lets GitHub build **both Windows and macOS installers automatically** without needing both machines:

1. Push the repository to GitHub.
2. Open the **Actions** tab → select **Build Desktop Installers (Windows & macOS)** → click **Run workflow** (or push a version tag like `git tag v1.0.0 && git push origin v1.0.0`).
3. Download your generated installers from the draft GitHub Release:
   - **Windows**: `pcXMB_0.1.0_x64-setup.exe` (NSIS) and `pcXMB_0.1.0_x64_en-US.msi`
   - **macOS (Apple Silicon M1/M2/M3/M4)**: `pcXMB_0.1.0_aarch64.dmg`
   - **macOS (Intel)**: `pcXMB_0.1.0_x86_64.dmg`

---

## Option 2: Build Locally on Windows

### Prerequisites
- [Node.js 20+](https://nodejs.org/)
- [Rust (rustup)](https://rustup.rs/)
- [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (select **Desktop development with C++**)
- WebView2 Runtime (already pre-installed on Windows 10/11)

### Build Commands
```powershell
npm install
npm install -D @tauri-apps/cli@^2
npm run tauri:build
```

Output installers are placed in:
- `src-tauri/target/release/bundle/nsis/pcXMB_0.1.0_x64-setup.exe`
- `src-tauri/target/release/bundle/msi/pcXMB_0.1.0_x64_en-US.msi`
- Portable executable: `src-tauri/target/release/pcxmb.exe`

---

## Option 3: Build Locally on macOS (Apple Silicon & Intel)

### Prerequisites
- [Node.js 20+](https://nodejs.org/)
- [Rust (rustup)](https://rustup.rs/)
- Xcode Command Line Tools:
  ```bash
  xcode-select --install
  ```

### Build Commands
```bash
npm install
npm install -D @tauri-apps/cli@^2

# Native build for your current Mac architecture
npm run tauri:build

# Optional: Universal binary (Apple Silicon + Intel in one .dmg)
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npx tauri build --target universal-apple-darwin
```

Output bundles are placed in:
- `src-tauri/target/release/bundle/dmg/pcXMB_0.1.0_*.dmg`
- `src-tauri/target/release/bundle/macos/pcXMB.app`

---

## Generating Custom App Icons

Before shipping a public release, generate platform icons (`.ico`, `.icns`, `.png`) from a single 1024×1024 PNG:

```bash
npx tauri icon path/to/pcxmb-icon-1024.png
```

---

## Platform Notes

| Feature | Windows | macOS |
|---|---|---|
| Storefronts scanned | Steam, Epic, GOG, Xbox/Game Pass, EA, Ubisoft, Battle.net | Steam, Epic, GOG, Battle.net, `/Applications/*.app` |
| Emulators | RetroArch (`.dll`), PCSX2, Dolphin | RetroArch (`.dylib`), PCSX2.app, Dolphin.app |
| Wi-Fi & Audio | `netsh wlan`, PowerShell CoreAudio, `DisplaySwitch.exe` | `networksetup`, `osascript` / CoreAudio, System Settings |
| Startup / Boot-to-Console | `HKCU\...\Run` Registry key | `~/Library/LaunchAgents/com.pcxmb.console.plist` |
| Portable Mode | `./pcXMB-data/` beside `pcxmb.exe` | `./pcXMB-data/` beside `pcXMB.app` |
| App Install Helper | `winget` / Microsoft Store | Homebrew Cask (`brew install --cask`) |
