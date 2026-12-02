use crate::models::{BrowserOption, LocalMediaFile};
use std::path::{Path, PathBuf};
use std::process::Command;
use walkdir::WalkDir;

#[cfg(target_os = "windows")]
fn expand_windows_path(raw: &str) -> PathBuf {
    if raw.contains("%LOCALAPPDATA%") {
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(raw.replace("%LOCALAPPDATA%", &local));
        }
    }
    PathBuf::from(raw)
}

fn open_os_target(target: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", target])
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
            "Fast web apps & controller extensions",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ),
        (
            "firefox",
            "Mozilla Firefox",
            "Independent Gecko engine & privacy controls",
            "/Applications/Firefox.app/Contents/MacOS/firefox",
        ),
        (
            "brave",
            "Brave Browser",
            "Built-in ad blocking for streaming & web browsing",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ),
        (
            "edge",
            "Microsoft Edge",
            "Supports fullscreen TV web-app mode",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ),
        (
            "opera",
            "Opera GX",
            "Gaming browser with CPU & RAM limiters",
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
            "Fast web apps & controller extensions",
            "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        ),
        (
            "firefox",
            "Mozilla Firefox",
            "Independent Gecko engine & privacy controls",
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

/// Launches the chosen default web browser (optionally opening a target URL)
pub fn launch_web_browser(browser_id: &str, url: &str) -> Result<(), String> {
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

            if let Some(app_name) = mac_app_name {
                if Path::new(&format!("/Applications/{}.app", app_name)).exists()
                    || Path::new(&format!("/System/Applications/{}.app", app_name)).exists()
                {
                    Command::new("open")
                        .args(["-a", app_name, target_url])
                        .spawn()
                        .map_err(|e| format!("Failed to launch {} on macOS: {}", app_name, e))?;
                    return Ok(());
                }
            }
        }
        return open_os_target(target_url);
    }

    #[cfg(not(target_os = "macos"))]
    {
        if browser_id != "system" {
            if let Some(exe) = resolve_browser_executable(browser_id) {
                let mut cmd = Command::new(&exe);
                if browser_id == "firefox" {
                    cmd.args(["-new-window", target_url]);
                } else {
                    cmd.args(["--start-fullscreen", target_url]);
                }
                cmd.spawn()
                    .map_err(|e| format!("Failed to launch browser {}: {}", exe.display(), e))?;
                return Ok(());
            }
        }

        open_os_target(target_url)
    }
}

/// Launches desktop / Store apps, protocol URIs (steam://), Discord, or fullscreen web apps across Windows & macOS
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
                    return Ok(());
                }
            }
            #[cfg(target_os = "macos")]
            {
                let _ = aumid;
                if let Some(path) = executable_path.filter(|p| p.ends_with(".app")) {
                    if Path::new(path).exists() {
                        if Command::new("open").args(["-a", path]).spawn().is_ok() {
                            return Ok(());
                        }
                    }
                }
                // Attempt native macOS app match for common streaming/media services before web fallback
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
                                return Ok(());
                            }
                        }
                    }
                }
            }
            if let Some(fallback_uri) = uri {
                return launch_web_browser(preferred_browser, fallback_uri);
            }
            Err("Unable to launch app and no fallback URI provided.".into())
        }
        "web-app" => {
            let target = uri.unwrap_or("https://www.youtube.com/tv");
            #[cfg(target_os = "macos")]
            {
                return launch_web_browser(preferred_browser, target);
            }
            #[cfg(not(target_os = "macos"))]
            {
                if preferred_browser != "system"
                    && preferred_browser != "firefox"
                    && preferred_browser != "safari"
                {
                    if let Some(exe) = resolve_browser_executable(preferred_browser) {
                        Command::new(&exe)
                            .args([&format!("--app={}", target), "--start-fullscreen"])
                            .spawn()
                            .map_err(|e| format!("Failed to launch web app {}: {}", target, e))?;
                        return Ok(());
                    }
                }
                launch_web_browser(preferred_browser, target)
            }
        }
        "uri" => {
            let target = uri.ok_or("Missing URI for protocol app launch.")?;
            open_os_target(target)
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
                            return Ok(());
                        }
                    }
                }
            }
            let target = uri.unwrap_or("discord://-/channels/@me");
            if open_os_target(target).is_ok() {
                return Ok(());
            }
            launch_web_browser(preferred_browser, "https://discord.com/app")
        }
        _ => {
            let path = executable_path.unwrap_or_default();
            #[cfg(target_os = "macos")]
            {
                if !path.is_empty() && path.ends_with(".app") && Path::new(path).exists() {
                    Command::new("open")
                        .args(["-a", path])
                        .spawn()
                        .map_err(|e| format!("Failed to launch {}: {}", path, e))?;
                    return Ok(());
                }
                if !path.is_empty() && Path::new(path).exists() {
                    Command::new(path)
                        .spawn()
                        .map_err(|e| format!("Failed to spawn {}: {}", path, e))?;
                    return Ok(());
                }
                if let Some(fallback_uri) = uri {
                    return launch_web_browser(preferred_browser, fallback_uri);
                }
                return Err(format!("Application not found at {}.", path));
            }
            #[cfg(not(target_os = "macos"))]
            {
                if path.is_empty() {
                    if let Some(fallback_uri) = uri {
                        return launch_web_browser(preferred_browser, fallback_uri);
                    }
                    return Err("Missing executable path.".into());
                }
                Command::new(path)
                    .spawn()
                    .map_err(|e| format!("Failed to spawn {}: {}", path, e))?;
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

/// Opens a local video or music file with the default OS media player
pub fn open_local_media_file(file_path: &str) -> Result<(), String> {
    open_os_target(file_path)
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
                "Jellyfin.JellyfinMediaPlayer" | "jellyfin-media-player" => Some("jellyfin-media-player"),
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
