use crate::models::GameItem;
use chrono::Utc;
use serde_json::Value;

pub async fn fetch_epic_promotions(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let url = "https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US";
    let resp = client
        .get(url)
        .header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)")
        .timeout(std::time::Duration::from_secs(10))
        .send()
        .await?;

    let json: Value = resp.json().await?;
    let elements = json["data"]["Catalog"]["searchStore"]["elements"]
        .as_array()
        .cloned()
        .unwrap_or_default();

    let mut items = Vec::new();

    for el in elements {
        let title = match el["title"].as_str() {
            Some(t) if !t.trim().is_empty() => t.trim().to_string(),
            _ => continue,
        };

        let description = el["description"].as_str().map(|s| s.to_string());
        let id = el["id"].as_str().unwrap_or("epic-unknown").to_string();

        let mut image_url = String::new();
        if let Some(images) = el["keyImages"].as_array() {
            for img in images {
                let img_type = img["type"].as_str().unwrap_or("");
                let url = img["url"].as_str().unwrap_or("");
                if img_type == "OfferImageWide" || img_type == "DieselStoreFrontWide" || img_type == "Thumbnail" {
                    image_url = url.to_string();
                    break;
                }
            }
            if image_url.is_empty() && !images.is_empty() {
                image_url = images[0]["url"].as_str().unwrap_or("").to_string();
            }
        }

        if image_url.contains("cdn1.epicgames.com") && !image_url.contains("resize=1") {
            let sep = if image_url.contains('?') { "&" } else { "?" };
            image_url = format!("{}{}w=640&resize=1", image_url, sep);
        }

        let original_price = el["price"]["totalPrice"]["originalPrice"].as_f64().unwrap_or(0.0) / 100.0;
        let discount_price = el["price"]["totalPrice"]["discountPrice"].as_f64().unwrap_or(0.0) / 100.0;

        // Check active and upcoming promotions
        let active_promo = el["promotions"]["promotionalOffers"]
            .as_array()
            .and_then(|arr| arr.first())
            .and_then(|obj| obj["promotionalOffers"].as_array())
            .and_then(|arr| arr.first());

        let upcoming_promo = el["promotions"]["upcomingPromotionalOffers"]
            .as_array()
            .and_then(|arr| arr.first())
            .and_then(|obj| obj["promotionalOffers"].as_array())
            .and_then(|arr| arr.first());

        let mut is_giveaway = false;
        let mut is_upcoming = false;
        let mut promo_start: Option<String> = None;
        let mut promo_end: Option<String> = None;

        if let Some(promo) = active_promo {
            let discount_pct = promo["discountSetting"]["discountPercentage"].as_i64().unwrap_or(0);
            if discount_pct == 0 && discount_price == 0.0 {
                is_giveaway = true;
                promo_start = promo["startDate"].as_str().map(String::from);
                promo_end = promo["endDate"].as_str().map(String::from);
            }
        } else if let Some(promo) = upcoming_promo {
            let discount_pct = promo["discountSetting"]["discountPercentage"].as_i64().unwrap_or(0);
            if discount_pct == 0 {
                is_upcoming = true;
                promo_start = promo["startDate"].as_str().map(String::from);
                promo_end = promo["endDate"].as_str().map(String::from);
            }
        }

        if !is_giveaway && !is_upcoming {
            continue;
        }

        let slug = el["productSlug"]
            .as_str()
            .or_else(|| el["urlSlug"].as_str())
            .unwrap_or("");
        let store_url = if slug.is_empty() {
            "https://store.epicgames.com/".to_string()
        } else {
            format!("https://store.epicgames.com/p/{}", slug)
        };

        items.push(GameItem {
            id: format!("epic-{}", id),
            title,
            description,
            image_url,
            store_name: "Epic Games Store".to_string(),
            store_url,
            game_type: if is_giveaway { "giveaway".into() } else { "deal".into() },
            original_price,
            current_price: discount_price,
            currency: "USD".to_string(),
            discount_percent: if original_price > 0.0 { 100 } else { 0 },
            promotion_start: promo_start,
            promotion_end: promo_end,
            historical_low: Some(0.0),
            historical_low_currency: Some("USD".to_string()),
            is_giveaway,
            is_free_to_play: false,
            is_upcoming,
            is_ending_soon: false,
            last_updated: Utc::now().to_rfc3339(),
            source: "epic".to_string(),
            score: 95,
        });
    }

    Ok(items)
}

