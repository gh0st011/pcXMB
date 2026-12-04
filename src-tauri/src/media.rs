use crate::models::{BrowserOption, LocalMediaFile};
use std::path::{Path, PathBuf};
use std::process::Command;
#[cfg(target_os = "macos")]
use std::time::Duration;
use walkdir::WalkDir;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[cfg(target_os = "windows")]
fn expand_windows_path(raw: &str) -> PathBuf {
    if raw.contains("%LOCALAPPDATA%") {
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(raw.replace("%LOCALAPPDATA%", &local));
        }
    }
    PathBuf::from(raw)
}

#[cfg(target_os = "macos")]
fn sanitize_applescript_str(input: &str) -> String {
    input.replace('\\', "").replace('"', "")
}

/// Returns a dedicated per-browser profile directory for pcXMB so Chromium browsers
/// (Chrome, Edge, Brave, Opera) ALWAYS launch in a true isolated fullscreen window
/// even when the user already has a personal browser session open.
fn console_browser_profile_dir(browser_id: &str) -> Option<PathBuf> {
    let base = dirs::data_dir()?;
    let dir = base.join("pcXMB").join("browser-profiles").join(browser_id);
    let _ = std::fs::create_dir_all(&dir);
    Some(dir)
}

/// Checks whether pcXMB has OS permission to automatically promote spawned apps into full-screen.
/// On Windows/Linux this is always true; on macOS it checks System Events Accessibility permission.
pub fn check_fullscreen_automation_permission() -> bool {
    #[cfg(target_os = "macos")]
    {
        let script = r#"
            tell application "System Events"
                return UI elements enabled
            end tell
        "#;
        if let Ok(output) = Command::new("osascript").args(["-e", script]).output() {
            let stdout = String::from_utf8_lossy(&output.stdout).trim().to_lowercase();
            return output.status.success() && stdout == "true";
        }
        false
    }
    #[cfg(not(target_os = "macos"))]
    {
        true
    }
}

/// Opens macOS System Settings → Privacy & Security → Accessibility so the user can enable
/// automatic fullscreen promotion for all spawned macOS apps in one click.
pub fn open_fullscreen_automation_settings() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")
            .spawn()
            .map_err(|e| format!("Failed to open macOS Accessibility settings: {}", e))?;
        Ok(())
    }
    #[cfg(not(target_os = "macos"))]
    {
        Ok(())
    }
}

/// Best-effort background helper that promotes newly spawned apps/windows into native fullscreen
/// on both macOS and Windows so the user never sees floating desktop windows or wallpaper.
pub fn promote_app_fullscreen(
    app_hint: Option<String>,
    pid_hint: Option<u32>,
    allow_fullscreen_hotkey: bool,
) {
    #[cfg(target_os = "macos")]
    {
        let _ = (pid_hint, allow_fullscreen_hotkey);
        std::thread::spawn(move || {
            let safe_name = app_hint
                .as_deref()
                .map(sanitize_applescript_str)
                .filter(|s| !s.is_empty());

            // Retry across ~6 seconds so slower Electron/media apps (Spotify, Discord, Steam, Plex)
            // have time to finish creating their main window before switching into native Full Screen
            let delays_ms = [400u64, 500, 600, 700, 750, 800, 850, 900];
            for delay in delays_ms {
                std::thread::sleep(Duration::from_millis(delay));

                let script = if let Some(ref name) = safe_name {
                    format!(
                        r#"
                        tell application "System Events"
                            if exists (application process "{name}") then
                                set targetProc to application process "{name}"
                                set frontmost of targetProc to true
                                if (count of windows of targetProc) > 0 then
                                    set w to front window of targetProc
                                    try
                                        if value of attribute "AXFullScreen" of w is true then
                                            return "DONE"
                                        end if
                                        set value of attribute "AXFullScreen" of w to true
                                        delay 0.15
                                        if value of attribute "AXFullScreen" of w is true then
                                            return "DONE"
                                        end if
                                    end try
                                    try
                                        tell menu bar 1 of targetProc
                                            repeat with m in menu bar items
                                                try
                                                    set viewMenu to menu 1 of m
                                                    repeat with mi in menu items of viewMenu
                                                        set itemName to name of mi as text
                                                        if itemName is "Enter Full Screen" or itemName is "Full Screen" or itemName is "Toggle Full Screen" then
                                                            click mi
                                                            return "DONE"
                                                        end if
                                                    end repeat
                                                end try
                                            end repeat
                                        end tell
                                    end try
                                    try
                                        keystroke "f" using {{control down, command down}}
                                        return "DONE"
                                    end try
                                end if
                            end if
                        end tell
                        return "WAIT"
                        "#
                    )
                } else {
                    r#"
                    tell application "System Events"
                        set targetProc to first application process whose frontmost is true
                        set procName to name of targetProc
                        if procName is not "pcXMB" and procName is not "pcxmb" then
                            if (count of windows of targetProc) > 0 then
                                set w to front window of targetProc
                                try
                                    if value of attribute "AXFullScreen" of w is true then
                                        return "DONE"
                                    end if
                                    set value of attribute "AXFullScreen" of w to true
                                    delay 0.15
                                    if value of attribute "AXFullScreen" of w is true then
                                        return "DONE"
                                    end if
                                end try
                                try
                                    keystroke "f" using {control down, command down}
                                    return "DONE"
                                end try
                            end if
                        end if
                    end tell
                    return "WAIT"
                    "#
                    .to_string()
                };

                if let Ok(output) = Command::new("osascript").args(["-e", &script]).output() {
                    let stdout = String::from_utf8_lossy(&output.stdout);
                    if stdout.trim() == "DONE" {
                        return;
                    }
                }
            }

            // Fallback for Safari if Accessibility permission hasn't been enabled yet
            if let Some(ref name) = safe_name {
                if name == "Safari" {
                    let bounds_script = r#"
                        tell application "Finder" to set deskBounds to bounds of window of desktop
                        tell application "Safari"
                            activate
                            if (count of windows) > 0 then
                                set bounds of front window to deskBounds
                            end if
                        end tell
                    "#;
                    let _ = Command::new("osascript").args(["-e", bounds_script]).output();
                }
            }
        });
    }

    #[cfg(target_os = "windows")]
    {
        let _ = app_hint;
        std::thread::spawn(move || {
            let pid_val = pid_hint.unwrap_or(0);
            let hotkey_flag = if allow_fullscreen_hotkey { "$true" } else { "$false" };

            let ps_script = format!(
                r#"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinFs {{
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
    [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
    public struct RECT {{ public int Left; public int Top; public int Right; public int Bottom; }}
}}
"@
$targetPid = {pid_val}
$allowHotkey = {hotkey_flag}
for ($i = 0; $i -lt 8; $i++) {{
    Start-Sleep -Milliseconds 550
    $hwnd = [IntPtr]::Zero
    if ($targetPid -gt 0) {{
        $p = Get-Process -Id $targetPid -ErrorAction SilentlyContinue
        if ($p -and $p.MainWindowHandle -ne [IntPtr]::Zero) {{
            $hwnd = $p.MainWindowHandle
        }}
    }}
    if ($hwnd -eq [IntPtr]::Zero) {{
        $fg = [WinFs]::GetForegroundWindow()
        if ($fg -ne [IntPtr]::Zero) {{
            [uint32]$fgPid = 0
            [void][WinFs]::GetWindowThreadProcessId($fg, [ref]$fgPid)
            $fgProc = Get-Process -Id $fgPid -ErrorAction SilentlyContinue
            if ($fgProc -and $fgProc.ProcessName -notmatch '^pcxmb$') {{
                $hwnd = $fg
            }}
        }}
    }}
    if ($hwnd -ne [IntPtr]::Zero) {{
        [void][WinFs]::ShowWindow($hwnd, 3)
        [void][WinFs]::SetForegroundWindow($hwnd)
        if ($allowHotkey) {{
            $rect = New-Object WinFs+RECT
            [void][WinFs]::GetWindowRect($hwnd, [ref]$rect)
            $sw = [WinFs]::GetSystemMetrics(0)
            $sh = [WinFs]::GetSystemMetrics(1)
            $w = $rect.Right - $rect.Left
            $h = $rect.Bottom - $rect.Top
            if ($w -lt $sw -or $h -lt $sh) {{
                [uint32]$wpid = 0
                [void][WinFs]::GetWindowThreadProcessId($hwnd, [ref]$wpid)
                $wproc = Get-Process -Id $wpid -ErrorAction SilentlyContinue
                if ($wproc -and $wproc.ProcessName -eq 'ApplicationFrameHost') {{
                    [WinFs]::keybd_event(0x5B, 0, 0, [UIntPtr]::Zero)
                    [WinFs]::keybd_event(0x10, 0, 0, [UIntPtr]::Zero)
                    [WinFs]::keybd_event(0x0D, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 40
                    [WinFs]::keybd_event(0x0D, 0, 2, [UIntPtr]::Zero)
                    [WinFs]::keybd_event(0x10, 0, 2, [UIntPtr]::Zero)
                    [WinFs]::keybd_event(0x5B, 0, 2, [UIntPtr]::Zero)
                }} elseif ($wproc -and $wproc.ProcessName -match 'firefox|vlc|mpv|wmplayer|spotify|discord') {{
                    [WinFs]::keybd_event(0x7A, 0, 0, [UIntPtr]::Zero)
                    Start-Sleep -Milliseconds 40
                    [WinFs]::keybd_event(0x7A, 0, 2, [UIntPtr]::Zero)
                }}
            }}
        }}
        break
    }}
}}
"#
            );

            let _ = Command::new("powershell")
                .args([
                    "-WindowStyle",
                    "Hidden",
                    "-NoProfile",
                    "-NonInteractive",
                    "-Command",
                    &ps_script,
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        });
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = (app_hint, pid_hint, allow_fullscreen_hotkey);
    }
}

fn open_os_target(target: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", target])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Failed to open {}: {}", target, e))?;
        Ok(())
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(target)
            .spawn()
            .map_err(|e| format!("Failed to open {}: {}", target, e))?;
        Ok(())
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(target)
            .spawn()
            .map_err(|e| format!("Failed to open {}: {}", target, e))?;
        Ok(())
    }
}

fn resolve_browser_executable(browser_id: &str) -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        let candidates: &[&str] = match browser_id {
            "edge" => &[
                "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
                "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
            ],
            "chrome" => &[
                "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
                "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
                "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe",
            ],
            "firefox" => &[
                "C:\\Program Files\\Mozilla Firefox\\firefox.exe",
                "C:\\Program Files (x86)\\Mozilla Firefox\\firefox.exe",
            ],
            "brave" => &[
                "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
                "%LOCALAPPDATA%\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
            ],
            "opera" => &[
                "%LOCALAPPDATA%\\Programs\\Opera GX\\opera.exe",
                "%LOCALAPPDATA%\\Programs\\Opera\\opera.exe",
            ],
            _ => return None,
        };

        for raw in candidates {
            let p = expand_windows_path(raw);
            if p.exists() {
                return Some(p);
            }
        }
        None
    }

    #[cfg(target_os = "macos")]
    {
        let candidates: &[&str] = match browser_id {
            "safari" => &["/Applications/Safari.app"],
            "chrome" => &["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
            "firefox" => &["/Applications/Firefox.app/Contents/MacOS/firefox"],
            "brave" => &["/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"],
            "edge" => &["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
            "opera" => &[
                "/Applications/Opera GX.app/Contents/MacOS/Opera",
                "/Applications/Opera.app/Contents/MacOS/Opera",
            ],
            _ => return None,
        };
        for raw in candidates {
            let p = PathBuf::from(raw);
            if p.exists() {
                return Some(p);
            }
        }
        None
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = browser_id;
        None
    }
}

/// Detects installed Windows or macOS browsers for the first-launch Default Browser prompt
pub fn detect_installed_browsers() -> Vec<BrowserOption> {
    #[cfg(target_os = "macos")]
    let specs: &[(&str, &str, &str, &str)] = &[
        (
            "safari",
            "Safari",
            "Built-in macOS browser with native media hardware acceleration",
            "/Applications/Safari.app",
        ),
        (
            "chrome",
            "Google Chrome",
            "True chromeless fullscreen TV web-app mode & controller extensions",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ),
        (
            "firefox",
            "Mozilla Firefox",
            "Independent Gecko engine with kiosk fullscreen mode",
            "/Applications/Firefox.app/Contents/MacOS/firefox",
        ),
        (
            "brave",
            "Brave Browser",
            "Built-in ad blocking & fullscreen TV web-app mode",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ),
        (
            "edge",
            "Microsoft Edge",
            "Supports chromeless fullscreen TV web-app mode",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ),
        (
            "opera",
            "Opera GX",
            "Gaming browser with fullscreen mode & resource limiters",
            "/Applications/Opera GX.app/Contents/MacOS/Opera",
        ),
    ];

    #[cfg(not(target_os = "macos"))]
    let specs: &[(&str, &str, &str, &str)] = &[
        (
            "edge",
            "Microsoft Edge",
            "Pre-installed on Windows · Supports fullscreen TV app mode",
            "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        ),
        (
            "chrome",
            "Google Chrome",
            "Fast web apps & fullscreen TV mode",
            "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        ),
        (
            "firefox",
            "Mozilla Firefox",
            "Independent Gecko engine with kiosk fullscreen mode",
            "C:\\Program Files\\Mozilla Firefox\\firefox.exe",
        ),
        (
            "brave",
            "Brave Browser",
            "Built-in ad blocking for streaming & web browsing",
            "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
        ),
        (
            "opera",
            "Opera GX",
            "Gaming browser with CPU & RAM limiters",
            "%LOCALAPPDATA%\\Programs\\Opera GX\\opera.exe",
        ),
    ];

    let mut list: Vec<BrowserOption> = specs
        .iter()
        .map(|(id, name, subtitle, fallback_path)| {
            let detected = resolve_browser_executable(id);
            BrowserOption {
                id: (*id).into(),
                name: (*name).into(),
                subtitle: (*subtitle).into(),
                executable_path: detected
                    .as_ref()
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_else(|| (*fallback_path).into()),
                installed: detected.is_some(),
            }
        })
        .collect();

    list.push(BrowserOption {
        id: "system".into(),
        name: if cfg!(target_os = "macos") {
            "macOS Default Browser".into()
        } else {
            "System Default Browser".into()
        },
        subtitle: "Delegates URLs directly to your operating system default handler".into(),
        executable_path: if cfg!(target_os = "macos") {
            "open".into()
        } else {
            "cmd /C start".into()
        },
        installed: true,
    });

    list
}

/// Launches the chosen default web browser in fullscreen mode (optionally as a chromeless TV web app)
fn launch_browser_fullscreen(browser_id: &str, url: &str, app_mode: bool) -> Result<(), String> {
    let target_url = if url.trim().is_empty() {
        "https://www.google.com"
    } else {
        url.trim()
    };

    #[cfg(target_os = "macos")]
    {
        if browser_id != "system" {
            let mac_app_name = match browser_id {
                "safari" => Some("Safari"),
                "chrome" => Some("Google Chrome"),
                "firefox" => Some("Firefox"),
                "brave" => Some("Brave Browser"),
                "edge" => Some("Microsoft Edge"),
                "opera" => {
                    if Path::new("/Applications/Opera GX.app").exists() {
                        Some("Opera GX")
                    } else {
                        Some("Opera")
                    }
                }
                _ => None,
            };

            let is_chromium = matches!(browser_id, "chrome" | "brave" | "edge" | "opera");

            if is_chromium {
                if let Some(exe) = resolve_browser_executable(browser_id) {
                    let mut cmd = Command::new(&exe);
                    if let Some(profile_dir) = console_browser_profile_dir(browser_id) {
                        cmd.arg(format!("--user-data-dir={}", profile_dir.display()));
                    }
                    cmd.args([
                        "--no-first-run",
                        "--no-default-browser-check",
                        "--start-fullscreen",
                        "--new-window",
                    ]);
                    if app_mode {
                        cmd.arg(format!("--app={}", target_url));
                    } else {
                        cmd.arg(target_url);
                    }
                    if cmd.spawn().is_ok() {
                        promote_app_fullscreen(mac_app_name.map(|s| s.to_string()), None, true);
                        return Ok(());
                    }
                }
            }

            if browser_id == "firefox" {
                if let Some(exe) = resolve_browser_executable("firefox") {
                    let mut cmd = Command::new(&exe);
                    if app_mode {
                        cmd.args(["--kiosk", target_url]);
                    } else {
                        cmd.args(["-new-window", target_url]);
                    }
                    if cmd.spawn().is_ok() {
                        promote_app_fullscreen(Some("Firefox".to_string()), None, true);
                        return Ok(());
                    }
                }
            }

            if browser_id == "safari" {
                // Open in a dedicated foreground Safari window so it enters its own Full-Screen Space cleanly
                let safe_url = sanitize_applescript_str(target_url);
                let safari_script = format!(
                    r#"
                    tell application "Safari"
                        activate
                        make new document with properties {{URL:"{safe_url}"}}
                    end tell
                    "#
                );
                let launched = Command::new("osascript")
                    .args(["-e", &safari_script])
                    .status()
                    .map(|s| s.success())
                    .unwrap_or(false);
                if !launched {
                    Command::new("open")
                        .args(["-a", "Safari", target_url])
                        .spawn()
                        .map_err(|e| format!("Failed to launch Safari on macOS: {}", e))?;
                }
                promote_app_fullscreen(Some("Safari".to_string()), None, true);
                return Ok(());
            }

            if let Some(app_name) = mac_app_name {
                if Path::new(&format!("/Applications/{}.app", app_name)).exists()
                    || Path::new(&format!("/System/Applications/{}.app", app_name)).exists()
                {
                    Command::new("open")
                        .args(["-a", app_name, target_url])
                        .spawn()
                        .map_err(|e| format!("Failed to launch {} on macOS: {}", app_name, e))?;
                    promote_app_fullscreen(Some(app_name.to_string()), None, true);
                    return Ok(());
                }
            }
        }

        open_os_target(target_url)?;
        promote_app_fullscreen(None, None, true);
        Ok(())
    }

    #[cfg(not(target_os = "macos"))]
    {
        if browser_id != "system" {
            if let Some(exe) = resolve_browser_executable(browser_id) {
                let mut cmd = Command::new(&exe);
                if browser_id == "firefox" {
                    if app_mode {
                        cmd.args(["--kiosk", target_url]);
                    } else {
                        cmd.args(["-new-window", target_url]);
                    }
                } else {
                    if let Some(profile_dir) = console_browser_profile_dir(browser_id) {
                        cmd.arg(format!("--user-data-dir={}", profile_dir.display()));
                    }
                    cmd.args([
                        "--no-first-run",
                        "--no-default-browser-check",
                        "--start-fullscreen",
                        "--new-window",
                    ]);
                    if app_mode {
                        cmd.arg(format!("--app={}", target_url));
                    } else {
                        cmd.arg(target_url);
                    }
                }
                let child = cmd
                    .spawn()
                    .map_err(|e| format!("Failed to launch browser {}: {}", exe.display(), e))?;
                promote_app_fullscreen(None, Some(child.id()), true);
                return Ok(());
            }
        }

        open_os_target(target_url)?;
        promote_app_fullscreen(None, None, true);
        Ok(())
    }
}

/// Launches the chosen default web browser in fullscreen (optionally opening a target URL)
pub fn launch_web_browser(browser_id: &str, url: &str) -> Result<(), String> {
    launch_browser_fullscreen(browser_id, url, false)
}

#[cfg(target_os = "macos")]
fn mac_app_name_from_path(path: &str) -> Option<String> {
    Path::new(path)
        .file_stem()
        .and_then(|s| s.to_str())
        .map(|s| s.to_string())
}

/// Launches desktop / Store apps, protocol URIs (steam://), Discord, or fullscreen web apps across Windows & macOS
/// and promotes every spawned window into fullscreen mode.
pub fn launch_windows_app(
    launch_method: &str,
    aumid: Option<&str>,
    uri: Option<&str>,
    executable_path: Option<&str>,
    preferred_browser: &str,
) -> Result<(), String> {
    match launch_method {
        "uwp-store" => {
            #[cfg(target_os = "windows")]
            if let Some(app_id) = aumid {
                let shell_target = format!("shell:AppsFolder\\{}", app_id);
                if Command::new("explorer.exe").arg(&shell_target).spawn().is_ok() {
                    promote_app_fullscreen(None, None, true);
                    return Ok(());
                }
            }
            #[cfg(target_os = "macos")]
            {
                let _ = aumid;
                if let Some(path) = executable_path.filter(|p| p.ends_with(".app")) {
                    if Path::new(path).exists() {
                        if Command::new("open").args(["-a", path]).spawn().is_ok() {
                            promote_app_fullscreen(mac_app_name_from_path(path), None, true);
                            return Ok(());
                        }
                    }
                }
                if let Some(target_uri) = uri {
                    let lower = target_uri.to_lowercase();
                    let mac_app = if lower.contains("spotify") {
                        Some("Spotify")
                    } else if lower.contains("plex") {
                        Some("Plex")
                    } else if lower.contains("music.apple") {
                        Some("Music")
                    } else if lower.contains("tv.apple") {
                        Some("TV")
                    } else {
                        None
                    };
                    if let Some(app_name) = mac_app {
                        if Path::new(&format!("/Applications/{}.app", app_name)).exists()
                            || Path::new(&format!("/System/Applications/{}.app", app_name)).exists()
                        {
                            if Command::new("open").args(["-a", app_name]).spawn().is_ok() {
                                promote_app_fullscreen(Some(app_name.to_string()), None, true);
                                return Ok(());
                            }
                        }
                    }
                }
            }
            if let Some(fallback_uri) = uri {
                return launch_browser_fullscreen(preferred_browser, fallback_uri, true);
            }
            Err("Unable to launch app and no fallback URI provided.".into())
        }
        "web-app" => {
            let target = uri.unwrap_or("https://www.youtube.com/tv");
            launch_browser_fullscreen(preferred_browser, target, true)
        }
        "uri" => {
            let target = uri.ok_or("Missing URI for protocol app launch.")?;
            let effective_target = if target == "steam://" || target == "steam://open/main" {
                "steam://open/bigpicture"
            } else {
                target
            };
            open_os_target(effective_target)?;
            promote_app_fullscreen(None, None, true);
            Ok(())
        }
        "discord" => {
            #[cfg(target_os = "windows")]
            {
                let discord_candidates = [
                    "%LOCALAPPDATA%\\Discord\\Update.exe",
                    "%LOCALAPPDATA%\\DiscordPTB\\Update.exe",
                    "%LOCALAPPDATA%\\DiscordCanary\\Update.exe",
                ];
                for candidate in discord_candidates {
                    let updater = expand_windows_path(candidate);
                    if updater.exists() {
                        let exe_name = if candidate.contains("PTB") {
                            "DiscordPTB.exe"
                        } else if candidate.contains("Canary") {
                            "DiscordCanary.exe"
                        } else {
                            "Discord.exe"
                        };
                        if Command::new(&updater)
                            .args(["--processStart", exe_name])
                            .spawn()
                            .is_ok()
                        {
                            promote_app_fullscreen(None, None, true);
                            return Ok(());
                        }
                    }
                }
            }
            #[cfg(target_os = "macos")]
            {
                for app_name in ["Discord", "Discord PTB", "Discord Canary"] {
                    if Path::new(&format!("/Applications/{}.app", app_name)).exists() {
                        if Command::new("open").args(["-a", app_name]).spawn().is_ok() {
                            promote_app_fullscreen(Some(app_name.to_string()), None, true);
                            return Ok(());
                        }
                    }
                }
            }
            let target = uri.unwrap_or("discord://-/channels/@me");
            if open_os_target(target).is_ok() {
                promote_app_fullscreen(Some("Discord".to_string()), None, true);
                return Ok(());
            }
            launch_browser_fullscreen(preferred_browser, "https://discord.com/app", true)
        }
        _ => {
            let path = executable_path.unwrap_or_default();
            #[cfg(target_os = "macos")]
            {
                if !path.is_empty() && path.ends_with(".app") && Path::new(path).exists() {
                    let lower = path.to_lowercase();
                    let mut cmd = Command::new("open");
                    cmd.args(["-a", path]);
                    if lower.contains("vlc.app") || lower.contains("iina.app") {
                        cmd.args(["--args", "--fullscreen"]);
                    }
                    cmd.spawn()
                        .map_err(|e| format!("Failed to launch {}: {}", path, e))?;
                    promote_app_fullscreen(mac_app_name_from_path(path), None, true);
                    return Ok(());
                }
                if !path.is_empty() && Path::new(path).exists() {
                    let mut cmd = Command::new(path);
                    let lower = path.to_lowercase();
                    if lower.contains("vlc") || lower.contains("iina") {
                        cmd.arg("--fullscreen");
                    }
                    cmd.spawn()
                        .map_err(|e| format!("Failed to spawn {}: {}", path, e))?;
                    promote_app_fullscreen(None, None, true);
                    return Ok(());
                }
                if let Some(fallback_uri) = uri {
                    return launch_browser_fullscreen(preferred_browser, fallback_uri, true);
                }
                return Err(format!("Application not found at {}.", path));
            }
            #[cfg(not(target_os = "macos"))]
            {
                if path.is_empty() {
                    if let Some(fallback_uri) = uri {
                        return launch_browser_fullscreen(preferred_browser, fallback_uri, true);
                    }
                    return Err("Missing executable path.".into());
                }
                let lower = path.to_lowercase();
                let mut cmd = Command::new(path);
                if lower.contains("vlc.exe") {
                    cmd.arg("--fullscreen");
                }
                let child = cmd
                    .spawn()
                    .map_err(|e| format!("Failed to spawn {}: {}", path, e))?;
                promote_app_fullscreen(None, Some(child.id()), true);
                Ok(())
            }
        }
    }
}

/// Scans the user's Videos/Movies or Music directory for local media files
pub fn scan_local_media(kind: &str, folder_path: &str) -> Vec<LocalMediaFile> {
    let root = if !folder_path.trim().is_empty() && Path::new(folder_path).exists() {
        PathBuf::from(folder_path)
    } else if kind == "video" {
        dirs::video_dir().unwrap_or_else(|| PathBuf::from("."))
    } else {
        dirs::audio_dir().unwrap_or_else(|| PathBuf::from("."))
    };

    if !root.exists() {
        return Vec::new();
    }

    let valid_exts: &[&str] = if kind == "video" {
        &["mp4", "mkv", "mov", "webm", "avi"]
    } else {
        &["flac", "mp3", "wav", "ogg", "m4a", "aac"]
    };

    let mut files = Vec::new();
    for entry in WalkDir::new(&root).max_depth(3).into_iter().flatten() {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        let Some(ext) = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
        else {
            continue;
        };
        if !valid_exts.contains(&ext.as_str()) {
            continue;
        }
        let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        let folder_label = path
            .parent()
            .and_then(|p| p.file_name())
            .and_then(|n| n.to_str())
            .unwrap_or("Local Library");

        files.push(LocalMediaFile {
            id: format!("local-{}-{}", kind, files.len() + 1),
            kind: kind.to_string(),
            title: stem.replace(['_', '-'], " "),
            subtitle: folder_label.to_string(),
            file_path: path.to_string_lossy().to_string(),
            duration: "Local".into(),
            format_label: ext.to_uppercase(),
            accent_color: if kind == "video" {
                "#38BDF8".into()
            } else {
                "#34D399".into()
            },
        });
    }

    files.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));
    files
}

/// Opens a local video or music file with the default OS media player and promotes it to fullscreen
pub fn open_local_media_file(file_path: &str) -> Result<(), String> {
    open_os_target(file_path)?;
    promote_app_fullscreen(None, None, true);
    Ok(())
}

#[cfg(target_os = "macos")]
fn find_homebrew_bin() -> Option<PathBuf> {
    for candidate in ["/opt/homebrew/bin/brew", "/usr/local/bin/brew"] {
        let p = PathBuf::from(candidate);
        if p.exists() {
            return Some(p);
        }
    }
    Some(PathBuf::from("brew"))
}

/// Installs selected services via winget on Windows or Homebrew Cask on macOS
pub fn install_store_apps(package_ids: &[String]) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        for pkg_id in package_ids {
            let trimmed = pkg_id.trim();
            if trimmed.is_empty() {
                continue;
            }
            let _ = Command::new("winget")
                .args([
                    "install",
                    "--id",
                    trimmed,
                    "--accept-package-agreements",
                    "--accept-source-agreements",
                    "--silent",
                ])
                .spawn();
        }
    }
    #[cfg(target_os = "macos")]
    {
        let brew_bin = find_homebrew_bin().unwrap_or_else(|| PathBuf::from("brew"));
        for pkg_id in package_ids {
            let trimmed = pkg_id.trim();
            if trimmed.is_empty() {
                continue;
            }
            let cask = match trimmed {
                "Discord.Discord" | "discord" => Some("discord"),
                "Spotify.Spotify" | "9NCBCSZSJRSB" | "spotify" => Some("spotify"),
                "Plex.Plex" | "Plex.PlexHTPC" | "plex" => Some("plex"),
                "plex-htpc" => Some("plex-htpc"),
                "Valve.Steam" | "steam" => Some("steam"),
                "VideoLAN.VLC" | "vlc" => Some("vlc"),
                "iina" => Some("iina"),
                "Jellyfin.JellyfinMediaPlayer" | "jellyfin-media-player" => {
                    Some("jellyfin-media-player")
                }
                "kodi" | "9NBLGGH4T892" => Some("kodi"),
                "Stremio.Stremio" | "stremio" => Some("stremio"),
                "tidal" => Some("tidal"),
                "qobuz" => Some("qobuz"),
                other if !other.contains('.') && !other.contains(' ') => Some(other),
                _ => None,
            };
            if let Some(cask_name) = cask {
                let _ = Command::new(&brew_bin)
                    .args(["install", "--cask", cask_name])
                    .spawn();
            }
        }
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = package_ids;
    }
    Ok(())
}
