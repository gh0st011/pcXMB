use crate::models::AppUpdateInfo;
use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

/// Checks GitHub Releases (`latest.json`) for a newer signed pcXMB version
pub async fn check_for_update(app: &AppHandle) -> Result<AppUpdateInfo, String> {
    let current_version = app.package_info().version.to_string();
    let updater = app
        .updater()
        .map_err(|e| format!("Updater unavailable: {}", e))?;

    match updater.check().await {
        Ok(Some(update)) => Ok(AppUpdateInfo {
            available: true,
            current_version,
            latest_version: Some(update.version),
            release_notes: update.body,
            published_at: update.date.map(|d| d.to_string()),
        }),
        Ok(None) => Ok(AppUpdateInfo {
            available: false,
            current_version,
            latest_version: None,
            release_notes: None,
            published_at: None,
        }),
        Err(e) => Err(format!("Update check failed: {}", e)),
    }
}

/// Downloads, cryptographically verifies, installs the latest pcXMB release, and restarts into it
pub async fn install_update(app: &AppHandle) -> Result<String, String> {
    let updater = app
        .updater()
        .map_err(|e| format!("Updater unavailable: {}", e))?;

    if let Some(update) = updater
        .check()
        .await
        .map_err(|e| format!("Update check failed: {}", e))?
    {
        let next_version = update.version.clone();
        let mut downloaded: u64 = 0;
        let app_progress = app.clone();
        let app_done = app.clone();

        update
            .download_and_install(
                move |chunk_len, total_len| {
                    downloaded += chunk_len as u64;
                    let pct = total_len
                        .map(|t| {
                            if t > 0 {
                                ((downloaded as f64 / t as f64) * 100.0).min(100.0) as u8
                            } else {
                                0
                            }
                        })
                        .unwrap_or(0);
                    let _ = app_progress.emit("xmb://update-progress", pct);
                },
                move || {
                    let _ = app_done.emit("xmb://update-progress", 100u8);
                },
            )
            .await
            .map_err(|e| format!("Failed to install update v{}: {}", next_version, e))?;

        app.restart();
    } else {
        Ok("pcXMB is already up to date.".into())
    }
}
