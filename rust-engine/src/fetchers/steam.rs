use crate::models::GameItem;
use chrono::Utc;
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

