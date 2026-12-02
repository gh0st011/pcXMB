use std::process::Command;
use tauri::{AppHandle, Manager};

/// Executes native Windows or macOS System/Power actions: Sleep, Restart, Shutdown, or Exit.
pub fn execute_power_action(app: &AppHandle, action: &str) -> Result<(), String> {
    match action {
        "exit" => {
            app.exit(0);
            Ok(())
        }
        "sleep" => {
            #[cfg(target_os = "windows")]
            {
                Command::new("rundll32.exe")
                    .args(["powrprof.dll,SetSuspendState", "0,1,0"])
                    .spawn()
                    .map_err(|e| format!("Failed to enter Sleep mode: {}", e))?;
                Ok(())
            }
            #[cfg(target_os = "macos")]
            {
                Command::new("pmset")
                    .arg("sleepnow")
                    .spawn()
                    .map_err(|e| format!("Failed to put Mac to sleep: {}", e))?;
                Ok(())
            }
            #[cfg(not(any(target_os = "windows", target_os = "macos")))]
            {
                Err("Sleep command is supported on Windows and macOS.".into())
            }
        }
        "restart" => {
            #[cfg(target_os = "windows")]
            {
                Command::new("shutdown")
                    .args(["/r", "/t", "0"])
                    .spawn()
                    .map_err(|e| format!("Failed to trigger Restart: {}", e))?;
                Ok(())
            }
            #[cfg(target_os = "macos")]
            {
                Command::new("osascript")
                    .args(["-e", "tell application \"System Events\" to restart"])
                    .spawn()
                    .map_err(|e| format!("Failed to restart macOS: {}", e))?;
                Ok(())
            }
            #[cfg(not(any(target_os = "windows", target_os = "macos")))]
            {
                Err("Restart command is supported on Windows and macOS.".into())
            }
        }
        "shutdown" => {
            #[cfg(target_os = "windows")]
            {
                Command::new("shutdown")
                    .args(["/s", "/t", "0"])
                    .spawn()
                    .map_err(|e| format!("Failed to trigger Shutdown: {}", e))?;
                Ok(())
            }
            #[cfg(target_os = "macos")]
            {
                Command::new("osascript")
                    .args(["-e", "tell application \"System Events\" to shut down"])
                    .spawn()
                    .map_err(|e| format!("Failed to shut down macOS: {}", e))?;
                Ok(())
            }
            #[cfg(not(any(target_os = "windows", target_os = "macos")))]
            {
                Err("Shutdown command is supported on Windows and macOS.".into())
            }
        }
        other => Err(format!("Unsupported power action: {}", other)),
    }
}

/// Registers or removes pcXMB at OS login (Windows HKCU Run registry key or macOS LaunchAgent plist)
pub fn configure_start_with_windows(enabled: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;

        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let (run_key, _) = hkcu
            .create_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Run")
            .map_err(|e| format!("Unable to open Windows Run key: {}", e))?;

        if enabled {
            let exe = std::env::current_exe()
                .map_err(|e| format!("Unable to resolve pcXMB executable path: {}", e))?;
            run_key
                .set_value("pcXMB", &format!("\"{}\"", exe.to_string_lossy()))
                .map_err(|e| format!("Failed to write startup registry value: {}", e))?;
        } else {
            let _ = run_key.delete_value("pcXMB");
        }
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        let home = dirs::home_dir().ok_or("Unable to resolve macOS home directory")?;
        let agents_dir = home.join("Library/LaunchAgents");
        let plist_path = agents_dir.join("com.pcxmb.console.plist");

        if enabled {
            std::fs::create_dir_all(&agents_dir).map_err(|e| e.to_string())?;
            let exe = std::env::current_exe()
                .map_err(|e| format!("Unable to resolve pcXMB binary path: {}", e))?;
            let plist = format!(
                r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.pcxmb.console</string>
    <key>ProgramArguments</key>
    <array>
        <string>{}</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
"#,
                exe.to_string_lossy()
            );
            std::fs::write(&plist_path, plist).map_err(|e| e.to_string())?;
        } else if plist_path.exists() {
            let _ = std::fs::remove_file(&plist_path);
        }
        Ok(())
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = enabled;
        Ok(())
    }
}

/// Toggles fullscreen borderless console window mode
pub fn configure_fullscreen_borderless(app: &AppHandle, enabled: bool) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window
            .set_decorations(!enabled)
            .map_err(|e| e.to_string())?;
        window.set_fullscreen(enabled).map_err(|e| e.to_string())?;
    }
    Ok(())
}
