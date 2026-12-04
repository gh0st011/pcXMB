use crate::launcher;
use crate::media;
use crate::models::{
    AppSettings, AppUpdateInfo, AudioOutputDevice, BrowserOption, GameEntry, LocalMediaFile,
    ScrapeResult, SystemPerformanceSnapshot, ThemeConfig, WifiNetwork,
};
use crate::network;
use crate::power;
use crate::scanner;
use crate::scraper;
use crate::telemetry;
use crate::themes;
use crate::updater;
use tauri::AppHandle;

#[tauri::command]
pub fn scan_game_libraries(custom_folders: Vec<String>) -> Vec<GameEntry> {
    scanner::scan_all_libraries(&custom_folders)
}

#[tauri::command]
pub fn launch_and_monitor_game(
    app: AppHandle,
    game_id: String,
    executable_path: String,
    install_dir: Option<String>,
    launch_uri: Option<String>,
    launch_args: Option<String>,
    emulator_core: Option<String>,
    emulator_backend: Option<String>,
    auto_suspend: Option<bool>,
) -> Result<(), String> {
    launcher::launch_and_monitor(
        app,
        game_id,
        executable_path,
        install_dir,
        launch_uri,
        launch_args,
        emulator_core,
        emulator_backend,
        auto_suspend.unwrap_or(true),
    )
}

#[tauri::command]
pub fn trigger_game_install(install_uri: String) -> Result<(), String> {
    launcher::trigger_game_install(&install_uri)
}

#[tauri::command]
pub fn open_install_folder(path_str: String) -> Result<(), String> {
    launcher::open_install_folder(&path_str)
}

#[tauri::command]
pub fn launch_windows_app(
    launch_method: String,
    aumid: Option<String>,
    uri: Option<String>,
    executable_path: Option<String>,
    preferred_browser: String,
) -> Result<(), String> {
    media::launch_windows_app(
        &launch_method,
        aumid.as_deref(),
        uri.as_deref(),
        executable_path.as_deref(),
        &preferred_browser,
    )
}

#[tauri::command]
pub fn detect_installed_browsers() -> Vec<BrowserOption> {
    media::detect_installed_browsers()
}

#[tauri::command]
pub fn launch_web_browser(browser_id: String, url: String) -> Result<(), String> {
    media::launch_web_browser(&browser_id, &url)
}

#[tauri::command]
pub fn scan_local_media(kind: String, folder_path: String) -> Vec<LocalMediaFile> {
    media::scan_local_media(&kind, &folder_path)
}

#[tauri::command]
pub fn open_local_media_file(file_path: String) -> Result<(), String> {
    media::open_local_media_file(&file_path)
}

#[tauri::command]
pub async fn scrape_steamgriddb_metadata(
    game_id: String,
    title: String,
    steam_app_id: Option<String>,
    api_key: String,
) -> ScrapeResult {
    scraper::scrape_and_cache_metadata(&game_id, &title, steam_app_id.as_deref(), &api_key).await
}

#[tauri::command]
pub fn scan_wifi_networks() -> Result<Vec<WifiNetwork>, String> {
    network::scan_wifi_networks()
}

#[tauri::command]
pub fn connect_wifi_network(ssid: String, password: String) -> Result<String, String> {
    network::connect_wifi_network(&ssid, &password)
}

#[tauri::command]
pub fn disconnect_wifi() -> Result<String, String> {
    network::disconnect_wifi()
}

#[tauri::command]
pub fn set_windows_volume(volume: u8) -> Result<(), String> {
    network::set_windows_volume(volume)
}

#[tauri::command]
pub fn list_audio_output_devices() -> Vec<AudioOutputDevice> {
    network::list_audio_output_devices()
}

#[tauri::command]
pub fn set_windows_audio_output(device_name: String) -> Result<String, String> {
    network::set_windows_audio_output(&device_name)
}

#[tauri::command]
pub fn set_display_output_mode(mode: String) -> Result<String, String> {
    network::set_display_output_mode(&mode)
}

#[tauri::command]
pub fn open_windows_bluetooth_settings() -> Result<(), String> {
    network::open_windows_bluetooth_settings()
}

#[tauri::command]
pub fn execute_power_command(app: AppHandle, action: String) -> Result<(), String> {
    power::execute_power_action(&app, &action)
}

#[tauri::command]
pub fn set_start_with_windows(enabled: bool) -> Result<(), String> {
    power::configure_start_with_windows(enabled)
}

#[tauri::command]
pub fn set_fullscreen_borderless(app: AppHandle, enabled: bool) -> Result<(), String> {
    power::configure_fullscreen_borderless(&app, enabled)
}

#[tauri::command]
pub fn load_themes_from_disk() -> Vec<ThemeConfig> {
    themes::load_themes_from_disk()
}

#[tauri::command]
pub fn save_theme_pack_to_disk(theme: ThemeConfig) -> Result<(), String> {
    themes::save_theme_pack_to_disk(&theme)
}

#[tauri::command]
pub fn install_store_apps(package_ids: Vec<String>) -> Result<(), String> {
    media::install_store_apps(&package_ids)
}

#[tauri::command]
pub fn save_app_settings(settings: AppSettings) -> Result<(), String> {
    themes::save_settings_to_disk(&settings)
}

#[tauri::command]
pub fn set_portable_mode(enabled: bool) -> Result<String, String> {
    themes::set_portable_mode(enabled)
}

#[tauri::command]
pub fn save_library_cache(games: Vec<GameEntry>) -> Result<usize, String> {
    themes::save_library_cache_to_disk(&games)
}

#[tauri::command]
pub fn load_library_cache() -> Vec<GameEntry> {
    themes::load_library_cache_from_disk()
}

#[tauri::command]
pub fn get_system_performance() -> SystemPerformanceSnapshot {
    telemetry::sample_system_performance()
}

#[tauri::command]
pub async fn check_for_app_update(app: AppHandle) -> Result<AppUpdateInfo, String> {
    updater::check_for_update(&app).await
}

#[tauri::command]
pub async fn install_app_update(app: AppHandle) -> Result<String, String> {
    updater::install_update(&app).await
}

#[tauri::command]
pub fn check_fullscreen_automation_permission() -> bool {
    media::check_fullscreen_automation_permission()
}

#[tauri::command]
pub fn open_fullscreen_automation_settings() -> Result<(), String> {
    media::open_fullscreen_automation_settings()
}
