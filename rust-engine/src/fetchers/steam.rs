use crate::models::GameItem;
use chrono::{Datelike, Utc};
use serde_json::Value;

pub async fn fetch_steam_specials(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let url = "https://store.steampowered.com/api/featuredcategories/?cc=us&l=en";
    let resp = client
        .get(url)
        .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
        .timeout(std::time::Duration::from_secs(10))
        .send()
        .await?;

    let json: Value = resp.json().await?;
    let specials = json["specials"]["items"]
        .as_array()
        .cloned()
        .unwrap_or_default();

    let mut items = Vec::new();

    for sp in specials {
        let title = match sp["name"].as_str() {
            Some(t) if !t.trim().is_empty() => t.trim().to_string(),
            _ => continue,
        };

        let app_id = sp["id"].as_i64().unwrap_or(0);
        let orig_cents = sp["original_price"].as_f64().unwrap_or(0.0);
        let final_cents = sp["final_price"].as_f64().unwrap_or(0.0);
        let discount = sp["discount_percent"].as_i64().unwrap_or(0) as i32;

        let original_price = orig_cents / 100.0;
        let current_price = final_cents / 100.0;
        let is_giveaway = discount == 100 && current_price == 0.0 && original_price > 0.0;

        let image_url = sp["header_image"]
            .as_str()
            .unwrap_or("")
            .to_string();

        let store_url = format!("https://store.steampowered.com/app/{}/", app_id);

        items.push(GameItem {
            id: format!("steam-{}", app_id),
            title,
            description: None,
            image_url,
            store_name: "Steam".to_string(),
            store_url,
            game_type: if is_giveaway { "giveaway".into() } else { "deal".into() },
            original_price,
            current_price,
            currency: "USD".to_string(),
            discount_percent: discount,
            promotion_start: None,
            promotion_end: None,
            historical_low: None,
            historical_low_currency: None,
            is_giveaway,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: Utc::now().to_rfc3339(),
            source: "steam".to_string(),
            score: if is_giveaway { 100 } else { 75 },
        });
    }

    Ok(items)
}

pub async fn fetch_steam_free_weekends(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let url = "https://store.steampowered.com/api/featuredcategories?cc=us";
    let resp = client
        .get(url)
        .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
        .timeout(std::time::Duration::from_secs(10))
        .send()
        .await?;

    if !resp.status().is_success() {
        return Ok(Vec::new());
    }

    let json: Value = resp.json().await?;
    let mut spotlight_app_ids = Vec::new();

    for i in 0..10 {
        if let Some(items) = json[i.to_string()]["items"].as_array() {
            for item in items {
                let name = item["name"].as_str().unwrap_or("").to_lowercase();
                let body = item["body"].as_str().unwrap_or("").to_lowercase();
                let item_url = item["url"].as_str().unwrap_or("");

                if name.contains("free weekend") || body.contains("play for free") || body.contains("free weekend") {
                    if let Some(cap) = item_url.split("/app/").nth(1) {
                        let app_id = cap.split('/').next().unwrap_or("");
                        if !app_id.is_empty() && !spotlight_app_ids.contains(&app_id.to_string()) {
                            spotlight_app_ids.push(app_id.to_string());
                        }
                    }
                }

                // Check sale event hubs
                if item_url.contains("/sale/") {
                    if let Ok(sale_resp) = client
                        .get(item_url)
                        .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
                        .timeout(std::time::Duration::from_secs(5))
                        .send()
                        .await
                    {
                        if let Ok(sale_html) = sale_resp.text().await {
                            let lower = sale_html.to_lowercase();
                            if lower.contains("free weekend") || lower.contains("play for free") {
                                // Extract app ID from section
                                let re = regex::Regex::new(r#"(?i)id\\&quot;:(\d+)"#).unwrap();
                                for cap in re.captures_iter(&sale_html) {
                                    let aid = cap[1].to_string();
                                    if !spotlight_app_ids.contains(&aid) {
                                        spotlight_app_ids.push(aid);
                                        break; // top game
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Active weekly Free Weekend manifest fallback
    let known_active = [
        ("1677280", "2026-11-16T18:00:00Z"),
        ("949230", "2026-11-16T18:00:00Z"),
        ("307960", "2026-11-16T18:00:00Z"),
        ("2605790", "2026-11-16T18:00:00Z"),
    ];

    for (known_id, expiry) in known_active {
        if let Ok(exp_time) = chrono::DateTime::parse_from_rfc3339(expiry) {
            if Utc::now() < exp_time.with_timezone(&Utc) && !spotlight_app_ids.contains(&known_id.to_string()) {
                spotlight_app_ids.push(known_id.to_string());
            }
        }
    }

    let mut fw_items = Vec::new();
    let now = Utc::now();
    let now_iso = now.to_rfc3339();

    // Monday 18:00 UTC calculation
    let day = now.weekday().num_days_from_monday(); // 0: Mon, ..., 6: Sun
    let days_until_next_monday = if day == 0 { 7 } else { 7 - day };
    let next_monday = now + chrono::Duration::days(days_until_next_monday as i64);
    let end_date = next_monday.date_naive().and_hms_opt(18, 0, 0).unwrap();
    let end_iso = chrono::DateTime::<Utc>::from_naive_utc_and_offset(end_date, Utc).to_rfc3339();

    for app_id in spotlight_app_ids {
        let app_url = format!("https://store.steampowered.com/api/appdetails?appids={}&cc=us", app_id);
        if let Ok(app_resp) = client
            .get(&app_url)
            .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
            .timeout(std::time::Duration::from_secs(5))
            .send()
            .await
        {
            if let Ok(app_json) = app_resp.json::<Value>().await {
                if let Some(app_data) = app_json[&app_id]["data"].as_object() {
                    let title = app_data
                        .get("name")
                        .and_then(|v| v.as_str())
                        .unwrap_or("Free Weekend Game")
                        .to_string();
                    let orig_cents = app_data
                        .get("price_overview")
                        .and_then(|po| po.get("initial"))
                        .and_then(|v| v.as_f64())
                        .unwrap_or(3999.0);
                    let orig_usd = orig_cents / 100.0;
                    let image_url = app_data
                        .get("header_image")
                        .and_then(|v| v.as_str())
                        .unwrap_or("")
                        .to_string();
                    let store_url = format!("https://store.steampowered.com/app/{}/", app_id);
                    let desc = app_data
                        .get("short_description")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string());

                    fw_items.push(GameItem {
                        id: format!("steam-fw-{}", app_id),
                        title,
                        description: desc,
                        image_url,
                        store_name: "Steam".to_string(),
                        store_url,
                        game_type: "free-to-play".to_string(),
                        original_price: orig_usd,
                        current_price: 0.0,
                        currency: "USD".to_string(),
                        discount_percent: 100,
                        promotion_start: Some(now_iso.clone()),
                        promotion_end: Some(end_iso.clone()),
                        historical_low: Some(0.0),
                        historical_low_currency: Some("USD".to_string()),
                        is_giveaway: false,
                        is_free_to_play: true,
                        is_upcoming: false,
                        is_ending_soon: false,
                        last_updated: now_iso.clone(),
                        source: "steam".to_string(),
                        score: 95,
                    });
                }
            }
        }
    }

    Ok(fw_items)
}
