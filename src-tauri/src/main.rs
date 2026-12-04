// Prevents additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod launcher;
mod media;
mod models;
mod network;
mod power;
mod scanner;
mod scraper;
mod telemetry;
mod themes;
mod updater;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            commands::scan_game_libraries,
            commands::launch_and_monitor_game,
            commands::trigger_game_install,
            commands::open_install_folder,
            commands::launch_windows_app,
            commands::detect_installed_browsers,
            commands::launch_web_browser,
            commands::scan_local_media,
            commands::open_local_media_file,
            commands::scrape_steamgriddb_metadata,
            commands::scan_wifi_networks,
            commands::connect_wifi_network,
            commands::disconnect_wifi,
            commands::set_windows_volume,
            commands::list_audio_output_devices,
            commands::set_windows_audio_output,
            commands::set_display_output_mode,
            commands::open_windows_bluetooth_settings,
            commands::execute_power_command,
            commands::set_start_with_windows,
            commands::set_fullscreen_borderless,
            commands::load_themes_from_disk,
            commands::save_theme_pack_to_disk,
            commands::install_store_apps,
            commands::save_app_settings,
            commands::set_portable_mode,
            commands::save_library_cache,
            commands::load_library_cache,
            commands::get_system_performance,
            commands::check_for_app_update,
            commands::install_app_update,
            commands::check_fullscreen_automation_permission,
            commands::open_fullscreen_automation_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running pcXMB Tauri application");
}
