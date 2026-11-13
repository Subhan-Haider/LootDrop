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
    let now = Utc::now();
    let now_iso = now.to_rfc3339();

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

        let promo_groups = el["promotions"]["promotionalOffers"].as_array().cloned().unwrap_or_default();
        let mut active_offer: Option<Value> = None;
        for g in promo_groups {
            if let Some(offers) = g["promotionalOffers"].as_array() {
                for off in offers {
                    if let (Some(s), Some(e)) = (off["startDate"].as_str(), off["endDate"].as_str()) {
                        if let (Ok(start), Ok(end)) = (chrono::DateTime::parse_from_rfc3339(s), chrono::DateTime::parse_from_rfc3339(e)) {
                            let start_utc = start.with_timezone(&Utc);
                            let end_utc = end.with_timezone(&Utc);
                            let pct = off["discountSetting"]["discountPercentage"].as_i64().unwrap_or(-1);
                            if now >= start_utc && now < end_utc && pct == 0 && discount_price == 0.0 {
                                active_offer = Some(off.clone());
                                break;
                            }
                        }
                    }
                }
            }
            if active_offer.is_some() {
                break;
            }
        }

        let upcoming_groups = el["promotions"]["upcomingPromotionalOffers"].as_array().cloned().unwrap_or_default();
        let mut upcoming_offer: Option<Value> = None;
        if active_offer.is_none() {
            for g in upcoming_groups {
                if let Some(offers) = g["promotionalOffers"].as_array() {
                    for off in offers {
                        if let (Some(s), Some(e)) = (off["startDate"].as_str(), off["endDate"].as_str()) {
                            if let (Ok(start), Ok(end)) = (chrono::DateTime::parse_from_rfc3339(s), chrono::DateTime::parse_from_rfc3339(e)) {
                                let start_utc = start.with_timezone(&Utc);
                                let end_utc = end.with_timezone(&Utc);
                                let pct = off["discountSetting"]["discountPercentage"].as_i64().unwrap_or(-1);
                                if now < start_utc && start_utc < end_utc && pct == 0 {
                                    upcoming_offer = Some(off.clone());
                                    break;
                                }
                            }
                        }
                    }
                }
                if upcoming_offer.is_some() {
                    break;
                }
            }
        }

        let is_giveaway = active_offer.is_some();
        let is_upcoming = upcoming_offer.is_some();

        if !is_giveaway && !is_upcoming {
            continue;
        }

        let (promo_start, promo_end) = if let Some(ref off) = active_offer {
            (off["startDate"].as_str().map(String::from), off["endDate"].as_str().map(String::from))
        } else if let Some(ref off) = upcoming_offer {
            (off["startDate"].as_str().map(String::from), off["endDate"].as_str().map(String::from))
        } else {
            (None, None)
        };

        let slug = el["productSlug"]
            .as_str()
            .or_else(|| el["urlSlug"].as_str())
            .unwrap_or("");
        let store_url = if slug.is_empty() {
            "https://store.epicgames.com/free-games".to_string()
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
            game_type: if is_giveaway { "giveaway".into() } else { "upcoming".into() },
            original_price: if original_price > 0.0 { original_price } else { 19.99 },
            current_price: 0.0,
            currency: "USD".to_string(),
            discount_percent: 100,
            promotion_start: promo_start,
            promotion_end: promo_end,
            historical_low: Some(0.0),
            historical_low_currency: Some("USD".to_string()),
            is_giveaway,
            is_free_to_play: false,
            is_upcoming,
            is_ending_soon: false,
            last_updated: now_iso.clone(),
            source: "epic".to_string(),
            score: if is_giveaway { 100 } else { 85 },
        });
    }

    Ok(items)
}
