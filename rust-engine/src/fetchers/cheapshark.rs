use crate::models::GameItem;
use chrono::Utc;
use serde_json::Value;

pub async fn fetch_cheapshark_deals(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let url = "https://www.cheapshark.com/api/1.0/deals?sortBy=Deal+Rating&pageSize=60";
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

    for d in elements {
        let title = match d["title"].as_str() {
            Some(t) if !t.trim().is_empty() => t.trim().to_string(),
            _ => continue,
        };

        let deal_id = d["dealID"].as_str().unwrap_or("");
        let normal_price = d["normalPrice"].as_str().unwrap_or("0").parse::<f64>().unwrap_or(0.0);
        let sale_price = d["salePrice"].as_str().unwrap_or("0").parse::<f64>().unwrap_or(0.0);
        let savings = d["savings"].as_str().unwrap_or("0").parse::<f64>().unwrap_or(0.0) as i32;

        let store_id = d["storeID"].as_str().unwrap_or("1");
        let store_name = match store_id {
            "1" => "Steam",
            "25" => "Epic Games Store",
            "7" => "GOG",
            "11" => "Humble Store",
            "2" => "GamersGate",
            "3" => "GreenManGaming",
            "15" => "Fanatical",
            _ => "Digital Store",
        };

        let image_url = d["thumb"].as_str().unwrap_or("").to_string();
        let store_url = format!("https://www.cheapshark.com/redirect?dealID={}", deal_id);

        let is_giveaway = sale_price == 0.0 && normal_price > 0.0;

        items.push(GameItem {
            id: format!("cs-{}", deal_id),
            title,
            description: None,
            image_url,
            store_name: store_name.to_string(),
            store_url,
            game_type: if is_giveaway { "giveaway".into() } else { "deal".into() },
            original_price: normal_price,
            current_price: sale_price,
            currency: "USD".to_string(),
            discount_percent: savings,
            promotion_start: None,
            promotion_end: None,
            historical_low: None,
            historical_low_currency: None,
            is_giveaway,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: Utc::now().to_rfc3339(),
            source: "cheapshark".to_string(),
            score: 70,
        });
    }

    Ok(items)
}

