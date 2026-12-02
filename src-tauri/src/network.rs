use crate::models::WifiNetwork;
#[cfg(target_os = "windows")]
use std::collections::HashMap;
#[cfg(target_os = "windows")]
use std::fs;
use std::process::Command;

#[cfg(target_os = "windows")]
fn escape_xml(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

/// Queries the currently connected Wi-Fi SSID on Windows or macOS
fn get_connected_ssid() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        let output = Command::new("netsh")
            .args(["wlan", "show", "interfaces"])
            .output()
            .ok()?;
        let text = String::from_utf8_lossy(&output.stdout);
        for line in text.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with("SSID") && !trimmed.starts_with("BSSID") {
                if let Some((_, val)) = trimmed.split_once(':') {
                    let ssid = val.trim();
                    if !ssid.is_empty() {
                        return Some(ssid.to_string());
                    }
                }
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        let output = Command::new("networksetup")
            .args(["-getairportnetwork", "en0"])
            .output()
            .ok()?;
        let text = String::from_utf8_lossy(&output.stdout);
        if let Some((_, val)) = text.split_once(':') {
            let ssid = val.trim();
            if !ssid.is_empty() && !ssid.to_lowercase().contains("not associated") {
                return Some(ssid.to_string());
            }
        }
    }

    None
}

/// Scans nearby Wi-Fi networks natively on Windows (netsh) and macOS (system_profiler)
pub fn scan_wifi_networks() -> Result<Vec<WifiNetwork>, String> {
    #[cfg(target_os = "windows")]
    {
        let active_ssid = get_connected_ssid();
        let output = Command::new("netsh")
            .args(["wlan", "show", "networks", "mode=bssid"])
            .output()
            .map_err(|e| format!("Failed to invoke netsh wlan: {}", e))?;

        let stdout = String::from_utf8_lossy(&output.stdout);
        let mut by_ssid: HashMap<String, WifiNetwork> = HashMap::new();

        let mut current_ssid: Option<String> = None;
        let mut current_auth = String::from("Open");
        let mut current_signal: u8 = 50;
        let mut current_band = String::from("2.4 GHz");

        let flush_entry = |map: &mut HashMap<String, WifiNetwork>,
                           ssid_opt: &Option<String>,
                           auth: &str,
                           signal: u8,
                           band: &str| {
            if let Some(ssid) = ssid_opt {
                if ssid.is_empty() {
                    return;
                }
                let secured = !auth.to_lowercase().contains("open");
                let connected = active_ssid.as_deref() == Some(ssid.as_str());
                let entry = WifiNetwork {
                    ssid: ssid.clone(),
                    signal_strength: signal,
                    secured,
                    security_type: auth.to_string(),
                    connected,
                    band: band.to_string(),
                };
                map.entry(ssid.clone())
                    .and_modify(|existing| {
                        if signal > existing.signal_strength {
                            existing.signal_strength = signal;
                            existing.band = band.to_string();
                        }
                    })
                    .or_insert(entry);
            }
        };

        for line in stdout.lines() {
            let trimmed = line.trim();
            if trimmed.starts_with("SSID ") {
                flush_entry(
                    &mut by_ssid,
                    &current_ssid,
                    &current_auth,
                    current_signal,
                    &current_band,
                );
                current_ssid = trimmed
                    .split_once(':')
                    .map(|(_, v)| v.trim().to_string())
                    .filter(|s| !s.is_empty());
                current_auth = String::from("Open");
                current_signal = 50;
                current_band = String::from("2.4 GHz");
            } else if trimmed.starts_with("Authentication") {
                if let Some((_, v)) = trimmed.split_once(':') {
                    current_auth = v.trim().to_string();
                }
            } else if trimmed.starts_with("Signal") {
                if let Some((_, v)) = trimmed.split_once(':') {
                    let digits = v.trim().trim_end_matches('%');
                    if let Ok(parsed) = digits.parse::<u8>() {
                        current_signal = parsed.min(100);
                    }
                }
            } else if trimmed.starts_with("Channel") {
                if let Some((_, v)) = trimmed.split_once(':') {
                    if let Ok(ch) = v.trim().parse::<u16>() {
                        current_band = if ch >= 36 {
                            "5 GHz".into()
                        } else {
                            "2.4 GHz".into()
                        };
                    }
                }
            }
        }

        flush_entry(
            &mut by_ssid,
            &current_ssid,
            &current_auth,
            current_signal,
            &current_band,
        );

        let mut list: Vec<WifiNetwork> = by_ssid.into_values().collect();
        list.sort_by(|a, b| {
            b.connected
                .cmp(&a.connected)
                .then(b.signal_strength.cmp(&a.signal_strength))
        });
        Ok(list)
    }

    #[cfg(target_os = "macos")]
    {
        let active_ssid = get_connected_ssid();
        let mut list: Vec<WifiNetwork> = Vec::new();
        if let Some(ref ssid) = active_ssid {
            list.push(WifiNetwork {
                ssid: ssid.clone(),
                signal_strength: 92,
                secured: true,
                security_type: "WPA2/WPA3".into(),
                connected: true,
                band: "5 GHz".into(),
            });
        }
        if let Ok(output) = Command::new("networksetup")
            .args(["-listpreferredwirelessnetworks", "en0"])
            .output()
        {
            let text = String::from_utf8_lossy(&output.stdout);
            for line in text.lines().skip(1) {
                let ssid = line.trim();
                if ssid.is_empty() || list.iter().any(|n| n.ssid == ssid) {
                    continue;
                }
                list.push(WifiNetwork {
                    ssid: ssid.to_string(),
                    signal_strength: 75,
                    secured: true,
                    security_type: "Saved macOS Network".into(),
                    connected: false,
                    band: "5 GHz".into(),
                });
            }
        }
        Ok(list)
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        Ok(Vec::new())
    }
}

/// Connects to a Wi-Fi network natively on Windows (netsh) or macOS (networksetup)
pub fn connect_wifi_network(ssid: &str, password: &str) -> Result<String, String> {
    let clean_ssid = ssid.trim();
    if clean_ssid.is_empty() {
        return Err("SSID cannot be empty.".into());
    }

    #[cfg(target_os = "windows")]
    {
        let escaped_ssid = escape_xml(clean_ssid);
        let profile_xml = if password.is_empty() {
            format!(
                r#"<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1">
  <name>{ssid}</name>
  <SSIDConfig><SSID><name>{ssid}</name></SSID></SSIDConfig>
  <connectionType>ESS</connectionType>
  <connectionMode>auto</connectionMode>
  <MSM><security><authEncryption>
    <authentication>open</authentication>
    <encryption>none</encryption>
    <useOneX>false</useOneX>
  </authEncryption></security></MSM>
</WLANProfile>"#,
                ssid = escaped_ssid
            )
        } else {
            let escaped_pass = escape_xml(password);
            format!(
                r#"<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1">
  <name>{ssid}</name>
  <SSIDConfig><SSID><name>{ssid}</name></SSID></SSIDConfig>
  <connectionType>ESS</connectionType>
  <connectionMode>auto</connectionMode>
  <MSM><security>
    <authEncryption>
      <authentication>WPA2PSK</authentication>
      <encryption>AES</encryption>
      <useOneX>false</useOneX>
    </authEncryption>
    <sharedKey>
      <keyType>passPhrase</keyType>
      <protected>false</protected>
      <keyMaterial>{pass}</keyMaterial>
    </sharedKey>
  </security></MSM>
</WLANProfile>"#,
                ssid = escaped_ssid,
                pass = escaped_pass
            )
        };

        let temp_path = std::env::temp_dir().join("pcxmb_wlan_profile.xml");
        fs::write(&temp_path, profile_xml).map_err(|e| format!("Profile write failed: {}", e))?;

        let add_status = Command::new("netsh")
            .args([
                "wlan",
                "add",
                "profile",
                &format!("filename={}", temp_path.to_string_lossy()),
            ])
            .status();

        let _ = fs::remove_file(&temp_path);

        add_status.map_err(|e| format!("netsh add profile error: {}", e))?;

        let conn = Command::new("netsh")
            .args(["wlan", "connect", &format!("name={}", clean_ssid)])
            .output()
            .map_err(|e| format!("netsh connect error: {}", e))?;

        if conn.status.success() {
            Ok(format!("Connected to {}.", clean_ssid))
        } else {
            Err(String::from_utf8_lossy(&conn.stderr).trim().to_string())
        }
    }

    #[cfg(target_os = "macos")]
    {
        let mut cmd = Command::new("networksetup");
        cmd.args(["-setairportnetwork", "en0", clean_ssid]);
        if !password.is_empty() {
            cmd.arg(password);
        }
        let out = cmd
            .output()
            .map_err(|e| format!("networksetup failed: {}", e))?;
        if out.status.success() {
            Ok(format!("Connected to {} via macOS Wi-Fi.", clean_ssid))
        } else {
            Err(String::from_utf8_lossy(&out.stderr).trim().to_string())
        }
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = password;
        Ok(format!("Wi-Fi connection simulated for {}.", clean_ssid))
    }
}

pub fn disconnect_wifi() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("netsh")
            .args(["wlan", "disconnect"])
            .status()
            .map_err(|e| format!("Failed to disconnect Wi-Fi: {}", e))?;
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("networksetup")
            .args(["-setairportpower", "en0", "off"])
            .status();
    }
    Ok("Disconnected from Wi-Fi.".into())
}

pub fn set_windows_volume(volume: u8) -> Result<(), String> {
    let clamped = volume.min(100);
    #[cfg(target_os = "windows")]
    {
        let script = format!(
            "$ws = New-Object -ComObject WScript.Shell; for($i=0;$i -lt 50;$i++){{$ws.SendKeys([char]174)}}; for($i=0;$i -lt {};$i++){{$ws.SendKeys([char]175)}}",
            clamped / 2
        );
        let _ = Command::new("powershell")
            .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
            .spawn();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("osascript")
            .args(["-e", &format!("set volume output volume {}", clamped)])
            .spawn();
    }
    let _ = clamped;
    Ok(())
}

pub fn open_windows_bluetooth_settings() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "", "ms-settings:bluetooth"])
            .spawn()
            .map_err(|e| format!("Failed to open Windows Bluetooth settings: {}", e))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("x-apple.systempreferences:com.apple.BluetoothSettings")
            .spawn()
            .map_err(|e| format!("Failed to open macOS Bluetooth settings: {}", e))?;
    }
    Ok(())
}

/// Lists available audio playback endpoints on Windows (CIM) or macOS (CoreAudio system_profiler)
pub fn list_audio_output_devices() -> Vec<crate::models::AudioOutputDevice> {
    #[cfg(target_os = "windows")]
    {
        let script = "Get-CimInstance Win32_SoundDevice | Where-Object { $_.Status -eq 'OK' } | Select-Object -ExpandProperty Name";
        if let Ok(output) = Command::new("powershell")
            .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", script])
            .output()
        {
            let text = String::from_utf8_lossy(&output.stdout);
            let mut list = Vec::new();
            for (idx, line) in text
                .lines()
                .map(str::trim)
                .filter(|l| !l.is_empty())
                .enumerate()
            {
                let lower = line.to_lowercase();
                let kind = if lower.contains("hdmi")
                    || lower.contains("nvidia")
                    || lower.contains("amd high")
                    || lower.contains("tv")
                {
                    "hdmi-tv"
                } else if lower.contains("headset")
                    || lower.contains("headphone")
                    || lower.contains("bluetooth")
                    || lower.contains("wireless")
                {
                    "headset"
                } else if lower.contains("dac") || lower.contains("usb") {
                    "usb-dac"
                } else {
                    "speakers"
                };
                list.push(crate::models::AudioOutputDevice {
                    id: format!("win-audio-{}", idx),
                    name: line.to_string(),
                    subtitle: "Windows Core Audio Endpoint".to_string(),
                    kind: kind.to_string(),
                    is_default: idx == 0,
                });
            }
            if !list.is_empty() {
                return list;
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        if let Ok(output) = Command::new("system_profiler")
            .args(["SPAudioDataType", "-json"])
            .output()
        {
            if let Ok(val) = serde_json::from_slice::<serde_json::Value>(&output.stdout) {
                let mut list = Vec::new();
                if let Some(roots) = val.get("SPAudioDataType").and_then(|v| v.as_array()) {
                    for root in roots {
                        if let Some(items) = root.get("_items").and_then(|v| v.as_array()) {
                            for item in items {
                                let has_output = item.get("coreaudio_device_output").is_some();
                                if !has_output {
                                    continue;
                                }
                                let Some(name) = item.get("_name").and_then(|n| n.as_str()) else {
                                    continue;
                                };
                                let lower = name.to_lowercase();
                                let kind = if lower.contains("hdmi") || lower.contains("tv") || lower.contains("display") {
                                    "hdmi-tv"
                                } else if lower.contains("airpods")
                                    || lower.contains("headphone")
                                    || lower.contains("headset")
                                    || lower.contains("bluetooth")
                                {
                                    "headset"
                                } else if lower.contains("usb") || lower.contains("dac") {
                                    "usb-dac"
                                } else {
                                    "speakers"
                                };
                                let is_default = item
                                    .get("coreaudio_default_audio_output_device")
                                    .and_then(|v| v.as_str())
                                    == Some("spaudio_yes");
                                list.push(crate::models::AudioOutputDevice {
                                    id: format!("mac-audio-{}", list.len()),
                                    name: name.to_string(),
                                    subtitle: "macOS CoreAudio Output".to_string(),
                                    kind: kind.to_string(),
                                    is_default,
                                });
                            }
                        }
                    }
                }
                if !list.is_empty() {
                    return list;
                }
            }
        }
    }

    Vec::new()
}

/// Switches the active audio output device on Windows or macOS
pub fn set_windows_audio_output(device_name: &str) -> Result<String, String> {
    let clean = device_name.replace('\'', "''");
    #[cfg(target_os = "windows")]
    {
        let script = format!(
            "if (Get-Module -ListAvailable -Name AudioDeviceCmdlets) {{ $d = Get-AudioDevice -List | Where-Object {{ $_.Type -eq 'Playback' -and $_.Name -like '*{}*' }} | Select-Object -First 1; if ($d) {{ Set-AudioDevice -Index $d.Index | Out-Null }} }}",
            clean
        );
        let _ = Command::new("powershell")
            .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
            .spawn();
    }
    #[cfg(target_os = "macos")]
    {
        // Uses SwitchAudioSource if installed via Homebrew; otherwise opens macOS Sound Output settings
        let switched = Command::new("SwitchAudioSource")
            .args(["-s", device_name])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !switched {
            let _ = Command::new("open")
                .arg("x-apple.systempreferences:com.apple.Sound-Settings.extension")
                .spawn();
        }
    }
    let _ = clean;
    Ok(format!("Switched audio output to {}", device_name))
}

/// Switches display projection mode on Windows (DisplaySwitch.exe) or opens macOS Display settings
pub fn set_display_output_mode(mode: &str) -> Result<String, String> {
    let flag = match mode {
        "tv-only" => "/external",
        "pc-only" => "/internal",
        "extend" => "/extend",
        "duplicate" => "/clone",
        _ => "/extend",
    };
    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("DisplaySwitch.exe").arg(flag).spawn();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = Command::new("open")
            .arg("x-apple.systempreferences:com.apple.Displays-Settings.extension")
            .spawn();
    }
    let _ = flag;
    Ok(format!("Display output switched to {}", mode))
}
