use crate::models::GameEntry;
use regex::Regex;
use serde::Deserialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

/// Cross-platform multi-storefront scanner for Windows & macOS:
/// - Steam (Windows Registry + VDF/ACF, macOS ~/Library/Application Support/Steam)
/// - Epic Games Launcher (Windows ProgramData & macOS Shared/Application Support Manifests)
/// - GOG Galaxy (Windows Registry & macOS /Applications/GOG Games)
/// - Xbox / PC Game Pass (Windows XboxGames roots)
/// - EA App (Windows Program Files\EA Games)
/// - Ubisoft Connect (Windows Registry Installs)
/// - Battle.net (Windows & macOS /Applications Blizzard titles)
/// - Custom folders (.exe/.lnk/.url on Windows, .app bundles on macOS & console ROMs)
pub fn scan_all_libraries(custom_folders: &[String]) -> Vec<GameEntry> {
    let mut results = Vec::new();
    let mut seen_ids = HashSet::new();

    let mut push_unique = |games: Vec<GameEntry>| {
        for game in games {
            if seen_ids.insert(game.id.clone()) {
                results.push(game);
            }
        }
    };

    push_unique(scan_steam_libraries());
    push_unique(scan_epic_manifests());
    push_unique(scan_gog_libraries());
    push_unique(scan_xbox_libraries());
    push_unique(scan_ea_libraries());
    push_unique(scan_ubisoft_libraries());
    push_unique(scan_battlenet_libraries());

    for folder in custom_folders {
        push_unique(scan_custom_directory(Path::new(folder)));
    }

    results.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));
    results
}

fn find_steam_root() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;
        if let Ok(hkcu) = RegKey::predef(HKEY_CURRENT_USER).open_subkey("Software\\Valve\\Steam") {
            if let Ok(path_str) = hkcu.get_value::<String, _>("SteamPath") {
                let p = PathBuf::from(path_str);
                if p.exists() {
                    return Some(p);
                }
            }
        }
        for candidate in [
            "C:\\Program Files (x86)\\Steam",
            "C:\\Program Files\\Steam",
            "D:\\Steam",
        ] {
            let p = PathBuf::from(candidate);
            if p.exists() {
                return Some(p);
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = dirs::home_dir() {
            let mac_steam = home.join("Library/Application Support/Steam");
            if mac_steam.exists() {
                return Some(mac_steam);
            }
        }
    }

    #[cfg(target_os = "linux")]
    {
        if let Some(home) = dirs::home_dir() {
            for rel in [".local/share/Steam", ".steam/steam"] {
                let p = home.join(rel);
                if p.exists() {
                    return Some(p);
                }
            }
        }
    }

    None
}

pub fn scan_steam_libraries() -> Vec<GameEntry> {
    let Some(steam_root) = find_steam_root() else {
        return Vec::new();
    };

    let mut library_roots: Vec<PathBuf> = vec![steam_root.clone()];
    let vdf_path = steam_root.join("steamapps").join("libraryfolders.vdf");

    if let Ok(content) = fs::read_to_string(&vdf_path) {
        if let Ok(path_re) = Regex::new(r#""path"\s+"([^"]+)""#) {
            for cap in path_re.captures_iter(&content) {
                let raw = cap[1].replace("\\\\", "\\");
                let candidate = PathBuf::from(raw);
                if candidate.exists() && !library_roots.contains(&candidate) {
                    library_roots.push(candidate);
                }
            }
        }
    }

    let appid_re = Regex::new(r#""appid"\s+"(\d+)""#).ok();
    let name_re = Regex::new(r#""name"\s+"([^"]+)""#).ok();
    let dir_re = Regex::new(r#""installdir"\s+"([^"]+)""#).ok();

    let mut games = Vec::new();

    for lib_root in library_roots {
        let steamapps = lib_root.join("steamapps");
        let Ok(entries) = fs::read_dir(&steamapps) else {
            continue;
        };

        for entry in entries.flatten() {
            let path = entry.path();
            let Some(file_name) = path.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            if !file_name.starts_with("appmanifest_") || !file_name.ends_with(".acf") {
                continue;
            }
            let Ok(acf) = fs::read_to_string(&path) else {
                continue;
            };

            let app_id = appid_re
                .as_ref()
                .and_then(|re| re.captures(&acf))
                .map(|c| c[1].to_string());
            let name = name_re
                .as_ref()
                .and_then(|re| re.captures(&acf))
                .map(|c| c[1].to_string());
            let install_dir = dir_re
                .as_ref()
                .and_then(|re| re.captures(&acf))
                .map(|c| c[1].to_string());

            let (Some(app_id), Some(title)) = (app_id, name) else {
                continue;
            };
            if app_id == "228980"
                || title.starts_with("Proton ")
                || title.contains("Steam Linux Runtime")
            {
                continue;
            }

            let game_folder = steamapps
                .join("common")
                .join(install_dir.unwrap_or_else(|| title.clone()));
            let exec_path = find_primary_executable(&game_folder)
                .unwrap_or_else(|| game_folder.clone())
                .to_string_lossy()
                .to_string();

            games.push(GameEntry {
                id: format!("steam-{}", app_id),
                title,
                subtitle: None,
                platform: "steam".into(),
                platform_label: "Steam".into(),
                executable_path: exec_path,
                install_dir: Some(game_folder.to_string_lossy().to_string()),
                launch_uri: Some(format!("steam://rungameid/{}", app_id)),
                launch_args: None,
                install_state: Some("installed".into()),
                install_size_gb: None,
                install_uri: Some(format!("steam://install/{}", app_id)),
                emulator_core: None,
                emulator_backend: None,
                steam_app_id: Some(app_id),
                playtime_minutes: 0,
                last_played: "Never".into(),
                is_favorite: false,
                is_hidden: false,
                hero_art: None,
                cover_gradient: ["#0D2448".into(), "#1D4ED8".into()],
                accent_color: "#60A5FA".into(),
                genre: "PC Game".into(),
                release_year: 2025,
                metadata_source: "fallback".into(),
            });
        }
    }

    games
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct EpicManifest {
    display_name: Option<String>,
    install_location: Option<String>,
    launch_executable: Option<String>,
    app_name: Option<String>,
    catalog_namespace: Option<String>,
    catalog_item_id: Option<String>,
    #[serde(default)]
    is_incomplete_install: bool,
}

fn epic_manifest_dirs() -> Vec<PathBuf> {
    let mut dirs_list = Vec::new();
    #[cfg(target_os = "windows")]
    {
        dirs_list.push(
            PathBuf::from(
                std::env::var("ProgramData").unwrap_or_else(|_| "C:\\ProgramData".into()),
            )
            .join("Epic")
            .join("EpicGamesLauncher")
            .join("Data")
            .join("Manifests"),
        );
    }
    #[cfg(target_os = "macos")]
    {
        dirs_list.push(PathBuf::from(
            "/Users/Shared/Epic Games/Launcher/Data/Manifests",
        ));
        if let Some(home) = dirs::home_dir() {
            dirs_list.push(
                home.join("Library/Application Support/Epic/EpicGamesLauncher/Data/Manifests"),
            );
        }
    }
    dirs_list
}

pub fn scan_epic_manifests() -> Vec<GameEntry> {
    let mut games = Vec::new();

    for manifest_dir in epic_manifest_dirs() {
        let Ok(entries) = fs::read_dir(&manifest_dir) else {
            continue;
        };

        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("item") {
                continue;
            }
            let Ok(raw) = fs::read_to_string(&path) else {
                continue;
            };
            let Ok(manifest) = serde_json::from_str::<EpicManifest>(&raw) else {
                continue;
            };
            if manifest.is_incomplete_install {
                continue;
            }

            let (Some(title), Some(install_loc), Some(app_name)) = (
                manifest.display_name,
                manifest.install_location,
                manifest.app_name,
            ) else {
                continue;
            };

            let exec_path = match manifest.launch_executable {
                Some(rel) if !rel.is_empty() => PathBuf::from(&install_loc)
                    .join(rel)
                    .to_string_lossy()
                    .to_string(),
                _ => install_loc.clone(),
            };

            let launch_uri = match (manifest.catalog_namespace, manifest.catalog_item_id) {
                (Some(ns), Some(item)) => format!(
                    "com.epicgames.launcher://apps/{}%3A{}%3A{}?action=launch&silent=true",
                    ns, item, app_name
                ),
                _ => format!(
                    "com.epicgames.launcher://apps/{}?action=launch&silent=true",
                    app_name
                ),
            };

            games.push(GameEntry {
                id: format!("epic-{}", app_name.to_lowercase()),
                title,
                subtitle: None,
                platform: "epic".into(),
                platform_label: "Epic Games".into(),
                executable_path: exec_path,
                install_dir: Some(install_loc),
                launch_uri: Some(launch_uri),
                launch_args: None,
                install_state: Some("installed".into()),
                install_size_gb: None,
                install_uri: None,
                emulator_core: None,
                emulator_backend: None,
                steam_app_id: None,
                playtime_minutes: 0,
                last_played: "Never".into(),
                is_favorite: false,
                is_hidden: false,
                hero_art: None,
                cover_gradient: ["#111827".into(), "#0284C7".into()],
                accent_color: "#38BDF8".into(),
                genre: "PC Game".into(),
                release_year: 2025,
                metadata_source: "fallback".into(),
            });
        }
    }

    games
}

/// Scans GOG Galaxy games (Windows Registry + macOS GOG Games folder)
pub fn scan_gog_libraries() -> Vec<GameEntry> {
    let mut games = Vec::new();
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::HKEY_LOCAL_MACHINE;
        use winreg::RegKey;
        if let Ok(root) = RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey("SOFTWARE\\WOW6432Node\\GOG.com\\Games")
        {
            for key_name in root.enum_keys().flatten() {
                let Ok(sub) = root.open_subkey(&key_name) else {
                    continue;
                };
                let title: String = sub
                    .get_value("gameName")
                    .or_else(|_| sub.get_value("GAMENAME"))
                    .unwrap_or_default();
                let exe: String = sub
                    .get_value("exe")
                    .or_else(|_| sub.get_value("EXE"))
                    .unwrap_or_default();
                let dir: String = sub
                    .get_value("path")
                    .or_else(|_| sub.get_value("PATH"))
                    .unwrap_or_default();
                if title.is_empty() || exe.is_empty() {
                    continue;
                }
                games.push(GameEntry {
                    id: format!("gog-{}", key_name),
                    title,
                    subtitle: Some("DRM-Free".into()),
                    platform: "gog".into(),
                    platform_label: "GOG Galaxy".into(),
                    executable_path: exe,
                    install_dir: if dir.is_empty() { None } else { Some(dir) },
                    launch_uri: None,
                    launch_args: None,
                    install_state: Some("installed".into()),
                    install_size_gb: None,
                    install_uri: Some(format!("goggalaxy://openGameView/{}", key_name)),
                    emulator_core: None,
                    emulator_backend: None,
                    steam_app_id: None,
                    playtime_minutes: 0,
                    last_played: "Never".into(),
                    is_favorite: false,
                    is_hidden: false,
                    hero_art: None,
                    cover_gradient: ["#2E1065".into(), "#A855F7".into()],
                    accent_color: "#C084FC".into(),
                    genre: "PC Game".into(),
                    release_year: 2024,
                    metadata_source: "fallback".into(),
                });
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        let mut gog_roots = vec![PathBuf::from("/Applications/GOG Games")];
        if let Some(home) = dirs::home_dir() {
            gog_roots.push(home.join("Applications/GOG Games"));
        }
        for root in gog_roots {
            let Ok(entries) = fs::read_dir(&root) else {
                continue;
            };
            for entry in entries.flatten() {
                let path = entry.path();
                if path.extension().and_then(|e| e.to_str()) != Some("app") {
                    continue;
                }
                let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
                    continue;
                };
                let slug: String = stem
                    .to_lowercase()
                    .chars()
                    .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
                    .collect();
                games.push(GameEntry {
                    id: format!("gog-mac-{}", slug),
                    title: stem.to_string(),
                    subtitle: Some("DRM-Free · macOS".into()),
                    platform: "gog".into(),
                    platform_label: "GOG Galaxy".into(),
                    executable_path: path.to_string_lossy().to_string(),
                    install_dir: Some(root.to_string_lossy().to_string()),
                    launch_uri: None,
                    launch_args: None,
                    install_state: Some("installed".into()),
                    install_size_gb: None,
                    install_uri: None,
                    emulator_core: None,
                    emulator_backend: None,
                    steam_app_id: None,
                    playtime_minutes: 0,
                    last_played: "Never".into(),
                    is_favorite: false,
                    is_hidden: false,
                    hero_art: None,
                    cover_gradient: ["#2E1065".into(), "#A855F7".into()],
                    accent_color: "#C084FC".into(),
                    genre: "Mac Game".into(),
                    release_year: 2024,
                    metadata_source: "fallback".into(),
                });
            }
        }
    }

    games
}

/// Scans Xbox / PC Game Pass games installed under X:\XboxGames folders (Windows)
pub fn scan_xbox_libraries() -> Vec<GameEntry> {
    let mut games = Vec::new();
    #[cfg(target_os = "windows")]
    for root_str in ["C:\\XboxGames", "D:\\XboxGames", "E:\\XboxGames"] {
        let root = Path::new(root_str);
        let Ok(entries) = fs::read_dir(root) else {
            continue;
        };
        for entry in entries.flatten() {
            let dir = entry.path();
            if !dir.is_dir() {
                continue;
            }
            let Some(folder_name) = dir.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            let content_dir = dir.join("Content");
            let search_dir = if content_dir.exists() {
                content_dir
            } else {
                dir.clone()
            };
            let Some(exec_path) = find_primary_executable(&search_dir) else {
                continue;
            };
            let slug: String = folder_name
                .to_lowercase()
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
                .collect();

            games.push(GameEntry {
                id: format!("xbox-{}", slug),
                title: folder_name.to_string(),
                subtitle: Some("PC Game Pass".into()),
                platform: "xbox".into(),
                platform_label: "Xbox / Game Pass".into(),
                executable_path: exec_path.to_string_lossy().to_string(),
                install_dir: Some(search_dir.to_string_lossy().to_string()),
                launch_uri: None,
                launch_args: None,
                install_state: Some("installed".into()),
                install_size_gb: None,
                install_uri: None,
                emulator_core: None,
                emulator_backend: None,
                steam_app_id: None,
                playtime_minutes: 0,
                last_played: "Never".into(),
                is_favorite: false,
                is_hidden: false,
                hero_art: None,
                cover_gradient: ["#052E16".into(), "#107C10".into()],
                accent_color: "#4ADE80".into(),
                genre: "PC Game".into(),
                release_year: 2025,
                metadata_source: "fallback".into(),
            });
        }
    }
    games
}

/// Scans EA App game directories (Windows)
pub fn scan_ea_libraries() -> Vec<GameEntry> {
    let mut games = Vec::new();
    #[cfg(target_os = "windows")]
    for root_str in ["C:\\Program Files\\EA Games", "D:\\EA Games", "E:\\EA Games"] {
        let root = Path::new(root_str);
        let Ok(entries) = fs::read_dir(root) else {
            continue;
        };
        for entry in entries.flatten() {
            let dir = entry.path();
            if !dir.is_dir() {
                continue;
            }
            let Some(title) = dir.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            let Some(exec_path) = find_primary_executable(&dir) else {
                continue;
            };
            let slug: String = title
                .to_lowercase()
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
                .collect();
            games.push(GameEntry {
                id: format!("ea-{}", slug),
                title: title.to_string(),
                subtitle: Some("EA App".into()),
                platform: "ea".into(),
                platform_label: "EA App".into(),
                executable_path: exec_path.to_string_lossy().to_string(),
                install_dir: Some(dir.to_string_lossy().to_string()),
                launch_uri: None,
                launch_args: None,
                install_state: Some("installed".into()),
                install_size_gb: None,
                install_uri: None,
                emulator_core: None,
                emulator_backend: None,
                steam_app_id: None,
                playtime_minutes: 0,
                last_played: "Never".into(),
                is_favorite: false,
                is_hidden: false,
                hero_art: None,
                cover_gradient: ["#450A0A".into(), "#DC2626".into()],
                accent_color: "#F87171".into(),
                genre: "PC Game".into(),
                release_year: 2024,
                metadata_source: "fallback".into(),
            });
        }
    }
    games
}

/// Scans Ubisoft Connect installs from Windows Registry
pub fn scan_ubisoft_libraries() -> Vec<GameEntry> {
    let mut games = Vec::new();
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::HKEY_LOCAL_MACHINE;
        use winreg::RegKey;
        if let Ok(root) = RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey("SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs")
        {
            for game_id in root.enum_keys().flatten() {
                let Ok(sub) = root.open_subkey(&game_id) else {
                    continue;
                };
                let Ok(install_dir) = sub.get_value::<String, _>("InstallDir") else {
                    continue;
                };
                let path = PathBuf::from(&install_dir);
                let title = path
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or(&game_id)
                    .to_string();
                let exec_path = find_primary_executable(&path)
                    .unwrap_or_else(|| path.clone())
                    .to_string_lossy()
                    .to_string();
                games.push(GameEntry {
                    id: format!("ubisoft-{}", game_id),
                    title,
                    subtitle: Some("Ubisoft Connect".into()),
                    platform: "ubisoft".into(),
                    platform_label: "Ubisoft Connect".into(),
                    executable_path: exec_path,
                    install_dir: Some(install_dir),
                    launch_uri: Some(format!("uplay://launch/{}/0", game_id)),
                    launch_args: None,
                    install_state: Some("installed".into()),
                    install_size_gb: None,
                    install_uri: Some(format!("uplay://install/{}/0", game_id)),
                    emulator_core: None,
                    emulator_backend: None,
                    steam_app_id: None,
                    playtime_minutes: 0,
                    last_played: "Never".into(),
                    is_favorite: false,
                    is_hidden: false,
                    hero_art: None,
                    cover_gradient: ["#1E3A8A".into(), "#2563EB".into()],
                    accent_color: "#60A5FA".into(),
                    genre: "PC Game".into(),
                    release_year: 2024,
                    metadata_source: "fallback".into(),
                });
            }
        }
    }
    games
}

/// Scans Battle.net installations on both Windows and macOS
pub fn scan_battlenet_libraries() -> Vec<GameEntry> {
    let mut games = Vec::new();
    #[cfg(target_os = "windows")]
    let known_products = [
        ("Diablo IV", "Fen", "C:\\Program Files (x86)\\Diablo IV\\Diablo IV.exe"),
        ("Overwatch", "Pro", "C:\\Program Files (x86)\\Overwatch\\_retail_\\Overwatch.exe"),
        ("World of Warcraft", "WoW", "C:\\Program Files (x86)\\World of Warcraft\\_retail_\\Wow.exe"),
        ("Hearthstone", "WTCG", "C:\\Program Files (x86)\\Hearthstone\\Hearthstone.exe"),
        ("StarCraft II", "S2", "C:\\Program Files (x86)\\StarCraft II\\StarCraft II.exe"),
    ];

    #[cfg(target_os = "macos")]
    let known_products = [
        ("World of Warcraft", "WoW", "/Applications/World of Warcraft/_retail_/World of Warcraft.app"),
        ("Hearthstone", "WTCG", "/Applications/Hearthstone/Hearthstone.app"),
        ("StarCraft II", "S2", "/Applications/StarCraft II/StarCraft II.app"),
        ("Diablo III", "D3", "/Applications/Diablo III/Diablo III.app"),
        ("Heroes of the Storm", "Hero", "/Applications/Heroes of the Storm/Heroes of the Storm.app"),
    ];

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let known_products: [(&str, &str, &str); 0] = [];

    for (title, code, candidate_exe) in known_products {
        let p = Path::new(candidate_exe);
        if p.exists() {
            games.push(GameEntry {
                id: format!("battlenet-{}", code.to_lowercase()),
                title: title.into(),
                subtitle: Some("Battle.net".into()),
                platform: "battlenet".into(),
                platform_label: "Battle.net".into(),
                executable_path: candidate_exe.into(),
                install_dir: p.parent().map(|d| d.to_string_lossy().to_string()),
                launch_uri: Some(format!("battlenet://{}", code)),
                launch_args: None,
                install_state: Some("installed".into()),
                install_size_gb: None,
                install_uri: Some(format!("battlenet://{}", code)),
                emulator_core: None,
                emulator_backend: None,
                steam_app_id: None,
                playtime_minutes: 0,
                last_played: "Never".into(),
                is_favorite: false,
                is_hidden: false,
                hero_art: None,
                cover_gradient: ["#0C4A6E".into(), "#00AEFF".into()],
                accent_color: "#38BDF8".into(),
                genre: "PC Game".into(),
                release_year: 2024,
                metadata_source: "fallback".into(),
            });
        }
    }

    games
}

fn core_ext() -> &'static str {
    #[cfg(target_os = "macos")]
    {
        "dylib"
    }
    #[cfg(target_os = "windows")]
    {
        "dll"
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        "so"
    }
}

/// Scans custom directories for .exe/.lnk/.url (Windows), .app bundles (macOS), and console ROMs
pub fn scan_custom_directory(root: &Path) -> Vec<GameEntry> {
    if !root.exists() {
        return Vec::new();
    }

    let ignored_tokens = [
        "unins",
        "setup",
        "redist",
        "crashreport",
        "crashhandler",
        "unitycrash",
        "dxwebsetup",
        "vcredist",
        "ue4prereq",
    ];

    let mut games = Vec::new();
    let ext_suffix = core_ext();

    for entry in WalkDir::new(root).max_depth(3).into_iter().flatten() {
        let path = entry.path();
        let is_mac_app_bundle = entry.file_type().is_dir()
            && path.extension().and_then(|e| e.to_str()) == Some("app");

        if !entry.file_type().is_file() && !is_mac_app_bundle {
            continue;
        }
        // Skip files nested inside a macOS .app bundle
        if !is_mac_app_bundle && path.to_string_lossy().contains(".app/") {
            continue;
        }

        let Some(ext) = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
        else {
            continue;
        };
        let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        let lower_stem = stem.to_lowercase();
        if ignored_tokens.iter().any(|tok| lower_stem.contains(tok)) {
            continue;
        }

        let lower_path = path.to_string_lossy().to_lowercase();

        let (platform, platform_label, emulator_core, emulator_backend) = match ext.as_str() {
            "exe" | "lnk" | "url" | "app" => ("standalone", "Standalone", None, None),
            "chd" | "iso" if lower_path.contains("ps2") => (
                "ps2",
                "PlayStation 2",
                Some("PCSX2".to_string()),
                Some("pcsx2".to_string()),
            ),
            "chd" | "cue" | "pbp"
                if lower_path.contains("ps1") || lower_path.contains("psx") =>
            {
                (
                    "ps1",
                    "PlayStation",
                    Some(format!("swanstation_libretro.{}", ext_suffix)),
                    Some("retroarch".to_string()),
                )
            }
            "rvz" | "gcm" => (
                "gamecube",
                "GameCube",
                Some("Dolphin".to_string()),
                Some("dolphin".to_string()),
            ),
            "z64" | "n64" | "v64" => (
                "n64",
                "Nintendo 64",
                Some(format!("mupen64plus_next_libretro.{}", ext_suffix)),
                Some("retroarch".to_string()),
            ),
            "sfc" | "smc" => (
                "snes",
                "Super Nintendo",
                Some(format!("snes9x_libretro.{}", ext_suffix)),
                Some("retroarch".to_string()),
            ),
            "gba" => (
                "gba",
                "Game Boy Advance",
                Some(format!("mgba_libretro.{}", ext_suffix)),
                Some("retroarch".to_string()),
            ),
            _ => continue,
        };

        let slug: String = lower_stem
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect();

        games.push(GameEntry {
            id: format!("{}-{}", platform, slug),
            title: stem.replace(['_', '-'], " "),
            subtitle: None,
            platform: platform.into(),
            platform_label: platform_label.into(),
            executable_path: path.to_string_lossy().to_string(),
            install_dir: path.parent().map(|d| d.to_string_lossy().to_string()),
            launch_uri: None,
            launch_args: None,
            install_state: Some("installed".into()),
            install_size_gb: None,
            install_uri: None,
            emulator_core,
            emulator_backend,
            steam_app_id: None,
            playtime_minutes: 0,
            last_played: "Never".into(),
            is_favorite: false,
            is_hidden: false,
            hero_art: None,
            cover_gradient: ["#0F172A".into(), "#334155".into()],
            accent_color: "#94A3B8".into(),
            genre: if platform == "standalone" {
                "PC Game".into()
            } else {
                "Console Title".into()
            },
            release_year: 2004,
            metadata_source: "fallback".into(),
        });
    }

    games
}

fn find_primary_executable(folder: &Path) -> Option<PathBuf> {
    #[cfg(target_os = "macos")]
    {
        if let Ok(entries) = fs::read_dir(folder) {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.extension().and_then(|e| e.to_str()) == Some("app") {
                    return Some(p);
                }
            }
        }
    }

    let mut best: Option<(u64, PathBuf)> = None;
    for entry in WalkDir::new(folder).max_depth(3).into_iter().flatten() {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        if path
            .extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
            != Some("exe".into())
        {
            continue;
        }
        let name = path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_lowercase();
        if name.contains("unins") || name.contains("crash") || name.contains("redist") {
            continue;
        }
        let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
        if best.as_ref().map(|(s, _)| size > *s).unwrap_or(true) {
            best = Some((size, path.to_path_buf()));
        }
    }
    best.map(|(_, p)| p)
}
