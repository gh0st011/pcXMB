use crate::models::ScrapeResult;
use reqwest::header::{AUTHORIZATION, HeaderMap, HeaderValue};
use serde::Deserialize;
use std::fs;
use std::path::{Path, PathBuf};

const SGDB_BASE: &str = "https://www.steamgriddb.com/api/v2";

#[derive(Deserialize)]
struct SgdbSingleResponse<T> {
    success: bool,
    data: Option<T>,
}

#[derive(Deserialize)]
struct SgdbListResponse<T> {
    success: bool,
    data: Vec<T>,
}

#[derive(Deserialize)]
struct SgdbGame {
    id: u64,
}

#[derive(Deserialize)]
struct SgdbMediaItem {
    url: String,
}

fn cache_dir_for_game(game_id: &str) -> PathBuf {
    let base = dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("pcXMB")
        .join("cache")
        .join(game_id);
    let _ = fs::create_dir_all(&base);
    base
}

/// Fetches hero, cover grid, logo, and icon assets from SteamGridDB API v2
/// and caches them locally in %APPDATA%/pcXMB/cache/{game_id}/.
/// Generates an offline SVG fallback banner if no API key is configured or offline.
pub async fn scrape_and_cache_metadata(
    game_id: &str,
    title: &str,
    steam_app_id: Option<&str>,
    api_key: &str,
) -> ScrapeResult {
    let cache_dir = cache_dir_for_game(game_id);
    let key = api_key.trim();

    if key.is_empty() {
        return generate_offline_fallback(game_id, title, &cache_dir, "No SteamGridDB API key configured; generated offline fallback artwork.");
    }

    let mut headers = HeaderMap::new();
    let Ok(auth_val) = HeaderValue::from_str(&format!("Bearer {}", key)) else {
        return generate_offline_fallback(game_id, title, &cache_dir, "Invalid SteamGridDB API key format; generated offline fallback artwork.");
    };
    headers.insert(AUTHORIZATION, auth_val);

    let Ok(client) = reqwest::Client::builder()
        .default_headers(headers)
        .timeout(std::time::Duration::from_secs(12))
        .build()
    else {
        return generate_offline_fallback(game_id, title, &cache_dir, "HTTP client error; generated offline fallback artwork.");
    };

    // Step 1: Resolve SteamGridDB internal game ID
    let sgdb_id = resolve_sgdb_game_id(&client, title, steam_app_id).await;
    let Some(sgdb_game_id) = sgdb_id else {
        return generate_offline_fallback(
            game_id,
            title,
            &cache_dir,
            "Title not matched on SteamGridDB (or offline); generated fallback artwork.",
        );
    };

    // Step 2: Fetch & cache Hero, Grid (Cover), Logo, and Icon
    let hero_path = fetch_and_cache_asset(
        &client,
        &format!("{}/heroes/game/{}", SGDB_BASE, sgdb_game_id),
        &cache_dir.join("hero.jpg"),
    )
    .await;

    let cover_path = fetch_and_cache_asset(
        &client,
        &format!("{}/grids/game/{}", SGDB_BASE, sgdb_game_id),
        &cache_dir.join("cover.jpg"),
    )
    .await;

    let logo_path = fetch_and_cache_asset(
        &client,
        &format!("{}/logos/game/{}", SGDB_BASE, sgdb_game_id),
        &cache_dir.join("logo.png"),
    )
    .await;

    let icon_path = fetch_and_cache_asset(
        &client,
        &format!("{}/icons/game/{}", SGDB_BASE, sgdb_game_id),
        &cache_dir.join("icon.png"),
    )
    .await;

    if hero_path.is_none() && cover_path.is_none() {
        return generate_offline_fallback(
            game_id,
            title,
            &cache_dir,
            "No downloadable assets returned by SteamGridDB; generated fallback artwork.",
        );
    }

    ScrapeResult {
        game_id: game_id.to_string(),
        source: "steamgriddb".into(),
        hero_art: hero_path,
        cover_art: cover_path,
        logo_art: logo_path,
        icon_art: icon_path,
        message: format!("Cached SteamGridDB artwork for {} locally.", title),
    }
}

async fn resolve_sgdb_game_id(
    client: &reqwest::Client,
    title: &str,
    steam_app_id: Option<&str>,
) -> Option<u64> {
    if let Some(app_id) = steam_app_id {
        let url = format!("{}/games/steam/{}", SGDB_BASE, app_id);
        if let Ok(resp) = client.get(url).send().await {
            if let Ok(parsed) = resp.json::<SgdbSingleResponse<SgdbGame>>().await {
                if parsed.success {
                    if let Some(g) = parsed.data {
                        return Some(g.id);
                    }
                }
            }
        }
    }

    let encoded = urlencoding::encode(title);
    let search_url = format!("{}/search/autocomplete/{}", SGDB_BASE, encoded);
    let resp = client.get(search_url).send().await.ok()?;
    let parsed = resp.json::<SgdbListResponse<SgdbGame>>().await.ok()?;
    if parsed.success {
        parsed.data.first().map(|g| g.id)
    } else {
        None
    }
}

async fn fetch_and_cache_asset(
    client: &reqwest::Client,
    endpoint: &str,
    dest_path: &Path,
) -> Option<String> {
    let resp = client.get(endpoint).send().await.ok()?;
    let parsed = resp.json::<SgdbListResponse<SgdbMediaItem>>().await.ok()?;
    if !parsed.success {
        return None;
    }
    let url = &parsed.data.first()?.url;
    let bytes = client.get(url).send().await.ok()?.bytes().await.ok()?;
    fs::write(dest_path, &bytes).ok()?;
    Some(dest_path.to_string_lossy().to_string())
}

fn generate_offline_fallback(
    game_id: &str,
    title: &str,
    cache_dir: &Path,
    reason: &str,
) -> ScrapeResult {
    let safe_title = title
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;");

    let svg = format!(
        r##"<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05132E"/>
      <stop offset="55%" stop-color="#0E346E"/>
      <stop offset="100%" stop-color="#040B18"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <path d="M0 640 Q 480 510 960 620 T 1920 560 L 1920 1080 L 0 1080 Z" fill="#60A5FA" fill-opacity="0.12"/>
  <text x="1760" y="920" text-anchor="end" font-family="Segoe UI, sans-serif" font-size="68" font-weight="600" fill="#FFFFFF" fill-opacity="0.22">{}</text>
</svg>"##,
        safe_title
    );

    let fallback_path = cache_dir.join("fallback-hero.svg");
    let _ = fs::write(&fallback_path, svg);

    ScrapeResult {
        game_id: game_id.to_string(),
        source: "fallback".into(),
        hero_art: Some(fallback_path.to_string_lossy().to_string()),
        cover_art: None,
        logo_art: None,
        icon_art: None,
        message: reason.to_string(),
    }
}
