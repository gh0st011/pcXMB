use crate::models::GameSessionEvent;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{Duration, Instant};
use sysinfo::{Pid, ProcessRefreshKind, RefreshKind, System};
use tauri::{AppHandle, Emitter, Manager};

fn open_system_uri(uri: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", uri])
            .spawn()
            .map_err(|e| format!("Failed to launch URI {}: {}", uri, e))?;
        Ok(())
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(uri)
            .spawn()
            .map_err(|e| format!("Failed to launch URI {}: {}", uri, e))?;
        Ok(())
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(uri)
            .spawn()
            .map_err(|e| format!("Failed to launch URI {}: {}", uri, e))?;
        Ok(())
    }
}

fn resolve_emulator_paths(backend: &str, core_opt: Option<String>) -> (PathBuf, Option<PathBuf>) {
    #[cfg(target_os = "macos")]
    {
        match backend {
            "retroarch" => {
                let raw_core = core_opt.unwrap_or_else(|| "snes9x_libretro.dylib".to_string());
                let mac_core = raw_core.replace(".dll", ".dylib");
                let cores_dir = dirs::home_dir()
                    .map(|h| h.join("Library/Application Support/RetroArch/cores"))
                    .unwrap_or_else(|| PathBuf::from("/Applications/RetroArch.app/Contents/Resources/cores"));
                (
                    PathBuf::from("/Applications/RetroArch.app/Contents/MacOS/RetroArch"),
                    Some(cores_dir.join(mac_core)),
                )
            }
            "pcsx2" => (PathBuf::from("/Applications/PCSX2.app/Contents/MacOS/PCSX2"), None),
            "dolphin" => (PathBuf::from("/Applications/Dolphin.app/Contents/MacOS/Dolphin"), None),
            _ => (PathBuf::from(backend), None),
        }
    }

    #[cfg(not(target_os = "macos"))]
    {
        match backend {
            "retroarch" => {
                let core_name = core_opt.unwrap_or_else(|| "snes9x_libretro.dll".to_string());
                let ra_dir = PathBuf::from("C:\\Emulators\\RetroArch");
                (ra_dir.join("retroarch.exe"), Some(ra_dir.join("cores").join(core_name)))
            }
            "pcsx2" => (PathBuf::from("C:\\Emulators\\PCSX2\\pcsx2-qt.exe"), None),
            "dolphin" => (PathBuf::from("C:\\Emulators\\Dolphin\\Dolphin.exe"), None),
            _ => (PathBuf::from(backend), None),
        }
    }
}

/// Launches games via protocol URI, direct executable / macOS .app bundle (with custom launch arguments),
/// or headless console emulator / RetroArch core; auto-suspends WebGL & minimizes pcXMB,
/// tracks active processes across third-party DRM handoffs, and restores pcXMB on exit.
pub fn launch_and_monitor(
    app: AppHandle,
    game_id: String,
    executable_path: String,
    install_dir: Option<String>,
    launch_uri: Option<String>,
    launch_args: Option<String>,
    emulator_core: Option<String>,
    emulator_backend: Option<String>,
    auto_suspend: bool,
) -> Result<(), String> {
    if auto_suspend {
        let _ = app.emit(
            "xmb://game-started",
            GameSessionEvent {
                game_id: game_id.clone(),
                elapsed_seconds: 0,
            },
        );
    }

    let target_image_name = Path::new(&executable_path)
        .file_stem()
        .or_else(|| Path::new(&executable_path).file_name())
        .and_then(|n| n.to_str())
        .map(|s| s.to_lowercase());
    let normalized_install_dir = install_dir
        .filter(|d| !d.trim().is_empty())
        .or_else(|| {
            Path::new(&executable_path)
                .parent()
                .map(|p| p.to_string_lossy().to_string())
        })
        .map(|s| s.to_lowercase());

    let parsed_args: Vec<String> = launch_args
        .unwrap_or_default()
        .split_whitespace()
        .map(|s| s.to_string())
        .collect();

    let direct_pid: Option<u32> = if emulator_backend.as_deref() == Some("retroarch") {
        let (ra_bin, core_path) = resolve_emulator_paths("retroarch", emulator_core);
        let core_str = core_path
            .unwrap_or_default()
            .to_string_lossy()
            .to_string();
        let child = Command::new(&ra_bin)
            .args(["-f", "-L", &core_str, &executable_path])
            .args(&parsed_args)
            .spawn()
            .map_err(|e| format!("Failed to launch RetroArch core directly: {}", e))?;
        Some(child.id())
    } else if emulator_backend.as_deref() == Some("pcsx2") {
        let (bin, _) = resolve_emulator_paths("pcsx2", None);
        let child = Command::new(&bin)
            .args(["-fullscreen", "-batch", &executable_path])
            .args(&parsed_args)
            .spawn()
            .map_err(|e| format!("Failed to launch PCSX2: {}", e))?;
        Some(child.id())
    } else if emulator_backend.as_deref() == Some("dolphin") {
        let (bin, _) = resolve_emulator_paths("dolphin", None);
        let child = Command::new(&bin)
            .args([
                "-b",
                "-C",
                "Dolphin.Display.Fullscreen=True",
                "-e",
                &executable_path,
            ])
            .args(&parsed_args)
            .spawn()
            .map_err(|e| format!("Failed to launch Dolphin: {}", e))?;
        Some(child.id())
    } else if let Some(uri) = launch_uri.filter(|u| !u.trim().is_empty()) {
        open_system_uri(&uri)?;
        crate::media::promote_app_fullscreen(None, None, false);
        None
    } else if cfg!(target_os = "macos") && executable_path.ends_with(".app") {
        let app_stem = Path::new(&executable_path)
            .file_stem()
            .and_then(|s| s.to_str())
            .map(|s| s.to_string());
        let mut cmd = Command::new("open");
        cmd.args(["-W", &executable_path]);
        if !parsed_args.is_empty() {
            cmd.arg("--args").args(&parsed_args);
        }
        let child = cmd
            .spawn()
            .map_err(|e| format!("Failed to launch macOS app {}: {}", executable_path, e))?;
        crate::media::promote_app_fullscreen(app_stem, None, false);
        Some(child.id())
    } else {
        let mut cmd = Command::new(&executable_path);
        if let Some(parent) = Path::new(&executable_path).parent() {
            cmd.current_dir(parent);
        }
        if !parsed_args.is_empty() {
            cmd.args(&parsed_args);
        }
        let child = cmd
            .spawn()
            .map_err(|e| format!("Failed to spawn {}: {}", executable_path, e))?;
        let pid = child.id();
        crate::media::promote_app_fullscreen(None, Some(pid), false);
        Some(pid)
    };

    // Background process monitor with third-party DRM child process handoff tracking
    tauri::async_runtime::spawn(async move {
        let started_at = Instant::now();
        let mut sys = System::new_with_specifics(
            RefreshKind::new().with_processes(ProcessRefreshKind::everything()),
        );

        let find_matching_pid = |sys_ref: &System| -> Option<Pid> {
            sys_ref
                .processes()
                .iter()
                .find(|(_, proc_info)| {
                    let pname = proc_info.name().to_string_lossy().to_lowercase();
                    if let Some(ref img) = target_image_name {
                        if pname == *img || pname.starts_with(img) {
                            return true;
                        }
                    }
                    if let (Some(ref dir), Some(exe)) = (&normalized_install_dir, proc_info.exe()) {
                        let exe_str = exe.to_string_lossy().to_lowercase();
                        if exe_str.starts_with(dir) && !pname.contains("crash") {
                            return true;
                        }
                    }
                    false
                })
                .map(|(pid, _)| *pid)
        };

        let mut tracked_pid = direct_pid.map(Pid::from_u32);
        if tracked_pid.is_none() {
            // Wait up to 45s for third-party storefront launchers to spawn the game process
            for _ in 0..45 {
                tokio::time::sleep(Duration::from_secs(1)).await;
                sys.refresh_processes(sysinfo::ProcessesToUpdate::All);
                if let Some(pid) = find_matching_pid(&sys) {
                    tracked_pid = Some(pid);
                    break;
                }
            }
        }

        // Hold the dark fullscreen curtain briefly while the target window opens so the OS desktop never flashes
        if auto_suspend {
            tokio::time::sleep(Duration::from_millis(1200)).await;
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.minimize();
                let _ = window.hide();
            }
        }

        if let Some(mut pid) = tracked_pid {
            loop {
                tokio::time::sleep(Duration::from_millis(1500)).await;
                sys.refresh_processes(sysinfo::ProcessesToUpdate::All);
                if sys.process(pid).is_none() {
                    if let Some(handoff_pid) = find_matching_pid(&sys) {
                        pid = handoff_pid;
                        continue;
                    }
                    break;
                }
            }
        } else {
            tokio::time::sleep(Duration::from_secs(3)).await;
        }

        let elapsed = started_at.elapsed().as_secs();

        if auto_suspend {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_fullscreen(true);
                let _ = window.set_focus();
            }
        }

        let _ = app.emit(
            "xmb://game-exited",
            GameSessionEvent {
                game_id,
                elapsed_seconds: elapsed,
            },
        );
    });

    Ok(())
}

/// Triggers an install URI (steam://install/..., uplay://install/..., goggalaxy://...)
pub fn trigger_game_install(install_uri: &str) -> Result<(), String> {
    if install_uri.trim().is_empty() {
        return Err("No install URI available for this title.".into());
    }
    open_system_uri(install_uri)
}

/// Opens the game's install directory in Windows Explorer or macOS Finder
pub fn open_install_folder(path_str: &str) -> Result<(), String> {
    let path = Path::new(path_str);
    let target_dir = if path.is_file() {
        path.parent().unwrap_or(path)
    } else {
        path
    };
    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(target_dir)
            .spawn()
            .map_err(|e| format!("Failed to open install folder: {}", e))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(target_dir)
            .spawn()
            .map_err(|e| format!("Failed to reveal folder in Finder: {}", e))?;
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(target_dir)
            .spawn()
            .map_err(|e| format!("Failed to open install folder: {}", e))?;
    }
    Ok(())
}
