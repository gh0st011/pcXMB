use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameEntry {
    pub id: String,
    pub title: String,
    pub subtitle: Option<String>,
    pub platform: String,
    pub platform_label: String,
    pub executable_path: String,
    #[serde(default)]
    pub install_dir: Option<String>,
    pub launch_uri: Option<String>,
    #[serde(default)]
    pub launch_args: Option<String>,
    #[serde(default)]
    pub install_state: Option<String>,
    #[serde(default)]
    pub install_size_gb: Option<f32>,
    #[serde(default)]
    pub install_uri: Option<String>,
    pub emulator_core: Option<String>,
    pub emulator_backend: Option<String>,
    pub steam_app_id: Option<String>,
    pub playtime_minutes: u64,
    pub last_played: String,
    pub is_favorite: bool,
    pub is_hidden: bool,
    pub hero_art: Option<String>,
    pub cover_gradient: [String; 2],
    pub accent_color: String,
    pub genre: String,
    pub release_year: u32,
    pub metadata_source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioOutputDevice {
    pub id: String,
    pub name: String,
    pub subtitle: String,
    pub kind: String,
    pub is_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserOption {
    pub id: String,
    pub name: String,
    pub subtitle: String,
    pub executable_path: String,
    pub installed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalMediaFile {
    pub id: String,
    pub kind: String,
    pub title: String,
    pub subtitle: String,
    pub file_path: String,
    pub duration: String,
    pub format_label: String,
    pub accent_color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WifiNetwork {
    pub ssid: String,
    pub signal_strength: u8,
    pub secured: bool,
    pub security_type: String,
    pub connected: bool,
    pub band: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemeWaveColors {
    pub bg_deep: String,
    pub bg_mid: String,
    pub bg_horizon: String,
    pub ribbon_primary: String,
    pub ribbon_secondary: String,
    pub sparkle_tint: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ThemeConfig {
    pub id: String,
    pub name: String,
    pub description: String,
    pub author: Option<String>,
    pub version: Option<String>,
    pub wave_colors: ThemeWaveColors,
    #[serde(default)]
    pub background_effect: Option<String>,
    pub ribbon_speed: f32,
    pub sparkle_density: f32,
    pub background_media_url: Option<String>,
    pub wallpaper_opacity: Option<f32>,
    pub font_family: String,
    pub sound_profile: String,
    pub icon_tint: String,
    pub accent_color: String,
    pub panel_bg: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    #[serde(default)]
    pub setup_completed: bool,
    pub category_order: Vec<String>,
    pub default_browser: Option<String>,
    pub local_video_folder: String,
    pub local_music_folder: String,
    pub active_theme_id: String,
    pub audio_muted: bool,
    pub system_volume: u8,
    pub bluetooth_enabled: bool,
    pub glyph_mode: String,
    pub steam_grid_db_api_key: String,
    pub custom_folders: Vec<String>,
    pub show_hidden_games: bool,
    #[serde(default = "default_true")]
    pub show_uninstalled_games: bool,
    #[serde(default = "default_true")]
    pub auto_suspend_on_launch: bool,
    #[serde(default)]
    pub boot_to_console: bool,
    pub start_with_windows: bool,
    pub fullscreen_borderless: bool,
    #[serde(default)]
    pub portable_mode: bool,
    #[serde(default)]
    pub active_audio_output_id: String,
    #[serde(default)]
    pub display_output_mode: String,
    #[serde(default)]
    pub performance_overlay_enabled: bool,
    #[serde(default = "default_perf_mode")]
    pub performance_overlay_mode: String,
    #[serde(default)]
    pub demo_mode: bool,
    #[serde(default = "default_true")]
    pub auto_update_enabled: bool,
}

fn default_true() -> bool {
    true
}

fn default_perf_mode() -> String {
    "compact".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemPerformanceSnapshot {
    pub cpu_usage_percent: f32,
    pub cpu_temp_c: f32,
    pub cpu_clock_ghz: f32,
    pub gpu_usage_percent: f32,
    pub gpu_temp_c: f32,
    pub vram_used_gb: f32,
    pub vram_total_gb: f32,
    pub ram_used_gb: f32,
    pub ram_total_gb: f32,
    pub power_watts: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScrapeResult {
    pub game_id: String,
    pub source: String,
    pub hero_art: Option<String>,
    pub cover_art: Option<String>,
    pub logo_art: Option<String>,
    pub icon_art: Option<String>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameSessionEvent {
    pub game_id: String,
    pub elapsed_seconds: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInfo {
    pub available: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
}
