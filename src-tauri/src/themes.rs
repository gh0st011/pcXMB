use crate::models::{AppSettings, GameEntry, ThemeConfig};
use std::fs;
use std::path::PathBuf;

fn portable_base_dir() -> PathBuf {
    let exe_dir = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .unwrap_or_else(|| PathBuf::from("."));

    // On macOS, step outside pcXMB.app/Contents/MacOS so ./pcXMB-data/ sits beside pcXMB.app
    #[cfg(target_os = "macos")]
    {
        if exe_dir.ends_with("Contents/MacOS") {
            if let Some(bundle_parent) = exe_dir.parent().and_then(|c| c.parent()).and_then(|a| a.parent()) {
                return bundle_parent.to_path_buf();
            }
        }
    }

    exe_dir
}

fn portable_flag_path() -> PathBuf {
    portable_base_dir().join("pcxmb-portable.flag")
}

fn portable_data_dir() -> PathBuf {
    portable_base_dir().join("pcXMB-data")
}

/// Resolves config root — automatically switches to single-folder `./pcXMB-data` when Portable Mode is active.
pub fn config_root() -> PathBuf {
    let dir = if portable_flag_path().exists() {
        portable_data_dir()
    } else {
        dirs::config_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("pcXMB")
    };
    let _ = fs::create_dir_all(&dir);
    dir
}

pub fn set_portable_mode(enabled: bool) -> Result<String, String> {
    let flag = portable_flag_path();
    if enabled {
        let data_dir = portable_data_dir();
        fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;
        fs::write(&flag, "portable=true").map_err(|e| e.to_string())?;
        Ok(format!("Portable Mode enabled ({})", data_dir.to_string_lossy()))
    } else {
        if flag.exists() {
            let _ = fs::remove_file(&flag);
        }
        Ok("Switched to standard system app storage.".into())
    }
}

/// Loads all valid JSON themes from ./themes and active config_root()/themes
pub fn load_themes_from_disk() -> Vec<ThemeConfig> {
    let mut loaded = Vec::new();
    let candidate_dirs = [PathBuf::from("themes"), config_root().join("themes")];

    for dir in candidate_dirs {
        let Ok(entries) = fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("json") {
                continue;
            }
            if let Ok(raw) = fs::read_to_string(&path) {
                if let Ok(theme) = serde_json::from_str::<ThemeConfig>(&raw) {
                    if !loaded.iter().any(|t: &ThemeConfig| t.id == theme.id) {
                        loaded.push(theme);
                    }
                }
            }
        }
    }

    loaded
}

pub fn save_theme_pack_to_disk(theme: &ThemeConfig) -> Result<(), String> {
    let dir = config_root().join("themes");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safe_id: String = theme
        .id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    let filename = if safe_id.is_empty() {
        "custom-pack.json".to_string()
    } else {
        format!("{}.json", safe_id)
    };
    let serialized = serde_json::to_string_pretty(theme).map_err(|e| e.to_string())?;
    fs::write(dir.join(filename), serialized).map_err(|e| e.to_string())
}

pub fn save_settings_to_disk(settings: &AppSettings) -> Result<(), String> {
    let path = config_root().join("settings.json");
    let serialized = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(path, serialized).map_err(|e| e.to_string())
}

/// Offline-first local library database persistence on disk (library.json)
pub fn save_library_cache_to_disk(games: &[GameEntry]) -> Result<usize, String> {
    let path = config_root().join("library.json");
    let serialized = serde_json::to_string_pretty(games).map_err(|e| e.to_string())?;
    fs::write(path, serialized).map_err(|e| e.to_string())?;
    Ok(games.len())
}

pub fn load_library_cache_from_disk() -> Vec<GameEntry> {
    let path = config_root().join("library.json");
    let Ok(raw) = fs::read_to_string(path) else {
        return Vec::new();
    };
    serde_json::from_str(&raw).unwrap_or_default()
}
