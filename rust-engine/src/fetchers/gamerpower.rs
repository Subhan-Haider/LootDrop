use crate::models::GameItem;
use chrono::Utc;
use serde_json::Value;

pub async fn fetch_gamerpower_giveaways(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let url = "https://www.gamerpower.com/api/giveaways?platform=steam";
    let resp = client
        .get(url)
        .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
        .timeout(std::time::Duration::from_secs(10))
        .send()
        .await?;

    let elements: Vec<Value> = match resp.json().await {
        Ok(arr) => arr,
        Err(_) => return Ok(Vec::new()),
    };

    let mut items = Vec::new();

    for g in elements {
        let title = match g["title"].as_str() {
            Some(t) if !t.trim().is_empty() => t.trim().to_string(),
            _ => continue,
        };

        let id = g["id"].as_i64().unwrap_or(0);
        let description = g["description"].as_str().map(|s| s.to_string());
        let image_url = g["image"]
            .as_str()
            .or_else(|| g["thumbnail"].as_str())
            .unwrap_or("")
            .to_string();

        let open_giveaway_url = g["open_giveaway_url"].as_str().unwrap_or("");
        let is_direct_steam = open_giveaway_url.contains("steampowered.com");
        let store_name = if is_direct_steam { "Steam" } else { "Other" };

        let worth_str = g["worth"].as_str().unwrap_or("$0.00");
        let worth = worth_str
            .trim_start_matches('$')
            .trim()
            .parse::<f64>()
            .unwrap_or(0.0);

        let end_date = g["end_date"].as_str().and_then(|d| {
            if d == "N/A" || d.is_empty() {
                None
            } else {
                Some(d.to_string())
            }
        });

        items.push(GameItem {
            id: format!("gp-{}", id),
            title,
            description,
            image_url,
            store_name: store_name.to_string(),
            store_url: open_giveaway_url.to_string(),
            game_type: "giveaway".to_string(),
            original_price: worth,
            current_price: 0.0,
            currency: "USD".to_string(),
            discount_percent: 100,
            promotion_start: None,
            promotion_end: end_date,
            historical_low: Some(0.0),
            historical_low_currency: Some("USD".to_string()),
            is_giveaway: true,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: Utc::now().to_rfc3339(),
            source: "gamerpower".to_string(),
            score: 95,
        });
    }

    Ok(items)
}

