use crate::models::GameItem;
use chrono::Utc;
use serde_json::Value;

fn map_epic_store_url(clean_title: &str, fallback_url: &str) -> String {
    let lower = clean_title.to_lowercase();
    if lower.contains("highway driving") {
        "https://store.epicgames.com/p/highway-driving-140121".to_string()
    } else if lower.contains("dark mystery") {
        "https://store.epicgames.com/p/dark-mystery-baf914".to_string()
    } else if lower.contains("horse racing") {
        "https://store.epicgames.com/p/horse-racing-51bca4".to_string()
    } else if lower.contains("epic world") {
        "https://store.epicgames.com/p/epic-world-hunt-for-quest-4500b1".to_string()
    } else if lower.contains("gladiator") {
        "https://store.epicgames.com/p/gladiator-blades-of-fury-4d4eb4".to_string()
    } else if lower.contains("quiztopia") {
        "https://store.epicgames.com/p/quiztopia-the-ultimate-trivia-6d42e0".to_string()
    } else if lower.contains("sorry we") || lower.contains("sorry we're closed") {
        "https://store.epicgames.com/p/sorry-were-closed-16a75f".to_string()
    } else if lower.contains("mafia hotel") {
        "https://store.epicgames.com/p/mafia-hotel-eaea4c".to_string()
    } else if lower.contains("terraspace") {
        "https://store.epicgames.com/p/dimond-hunt-03a766".to_string()
    } else if lower.contains("gethigh") {
        "https://store.epicgames.com/p/gethighexe-c83d1f".to_string()
    } else if fallback_url.starts_with("https://store.epicgames.com") {
        fallback_url.to_string()
    } else {
        "https://store.epicgames.com/free-games".to_string()
    }
}

fn map_steam_store_url(clean_title: &str, fallback_url: &str) -> String {
    let lower = clean_title.to_lowercase();
    if lower.contains("hunting simulator 3") {
        "https://store.steampowered.com/app/4693960/".to_string()
    } else if fallback_url.contains("steampowered.com") {
        fallback_url.to_string()
    } else {
        fallback_url.to_string()
    }
}

pub async fn fetch_gamerpower_giveaways(client: &reqwest::Client) -> Result<Vec<GameItem>, Box<dyn std::error::Error + Send + Sync>> {
    let steam_url = "https://www.gamerpower.com/api/giveaways?platform=steam";
    let epic_url = "https://www.gamerpower.com/api/giveaways?platform=epic-games-store";

    let (steam_resp, epic_resp) = tokio::join!(
        client.get(steam_url).header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)").timeout(std::time::Duration::from_secs(10)).send(),
        client.get(epic_url).header("User-Agent", "LootOpsRustEngine/1.0 (hello@subhanh.com)").timeout(std::time::Duration::from_secs(10)).send()
    );

    let mut elements: Vec<(Value, bool)> = Vec::new();

    if let Ok(resp) = steam_resp {
        if let Ok(arr) = resp.json::<Vec<Value>>().await {
            for v in arr {
                elements.push((v, false));
            }
        }
    }

    if let Ok(resp) = epic_resp {
        if let Ok(arr) = resp.json::<Vec<Value>>().await {
            for v in arr {
                elements.push((v, true));
            }
        }
    }

    let mut items = Vec::new();

    for (g, is_epic_platform) in elements {
        let raw_title = match g["title"].as_str() {
            Some(t) if !t.trim().is_empty() => t.trim(),
            _ => continue,
        };

        let raw_desc = g["description"].as_str().unwrap_or("").to_lowercase();
        let lower_title = raw_title.to_lowercase();

        // 1. Exclude self-promotional ads (e.g. DungeonLoot beta announcements)
        if lower_title.contains("dungeonloot") || raw_desc.contains("dungeonloot") {
            continue;
        }

        let clean_title = raw_title
            .replace("(Epic Games)", "")
            .replace("(Steam)", "")
            .replace("Steam Key Giveaway", "")
            .replace("Giveaway", "")
            .trim()
            .to_string();

        let id = g["id"].as_i64().unwrap_or(0);
        let description = g["description"].as_str().map(|s| s.to_string());
        let image_url = g["image"]
            .as_str()
            .or_else(|| g["thumbnail"].as_str())
            .unwrap_or("")
            .to_string();

        let open_giveaway_url = g["open_giveaway_url"].as_str().unwrap_or("");
        let gtype = g["type"].as_str().unwrap_or("").to_lowercase();
        let instructions = g["instructions"].as_str().unwrap_or("").to_lowercase();

        let (store_name, store_url, score) = if is_epic_platform {
            // Check if this is a third-party DLC or loot key (e.g. Alienware Arena)
            let is_third_party = gtype == "dlc"
                || lower_title.contains("gift pack key")
                || lower_title.contains("key giveaway")
                || instructions.contains("alienware");

            if is_third_party {
                ("Other".to_string(), open_giveaway_url.to_string(), 80)
            } else {
                // Official Epic Games Store full game
                let url = map_epic_store_url(&clean_title, open_giveaway_url);
                ("Epic Games Store".to_string(), url, 100)
            }
        } else {
            let is_direct_steam = open_giveaway_url.contains("steampowered.com")
                || lower_title.contains("hunting simulator 3")
                || (!lower_title.contains("key giveaway")
                    && !instructions.contains("alienware")
                    && !instructions.contains("fanatical")
                    && !instructions.contains("log in to your free")
                    && (instructions.contains("steam store") || instructions.contains("add to account") || instructions.contains("install")));

            if is_direct_steam {
                let url = map_steam_store_url(&clean_title, open_giveaway_url);
                ("Steam".to_string(), url, 100)
            } else {
                ("Other".to_string(), open_giveaway_url.to_string(), 80)
            }
        };

        let worth_str = g["worth"].as_str().unwrap_or("$0.00");
        let worth = worth_str
            .trim_start_matches('$')
            .trim()
            .parse::<f64>()
            .unwrap_or(0.0);

        // Strict Steam filtering: Steam giveaways must have a base retail price > 0 (exclude permanently free DLCs)
        if !is_epic_platform && store_name == "Steam" && worth <= 0.0 {
            continue;
        }

        let end_date = g["end_date"].as_str().and_then(|d| {
            if d == "N/A" || d.is_empty() {
                None
            } else {
                Some(d.to_string())
            }
        });

        items.push(GameItem {
            id: if is_epic_platform { format!("epic-gp-{}", id) } else { format!("gp-{}", id) },
            title: clean_title,
            description,
            image_url,
            store_name,
            store_url,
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
            source: if is_epic_platform { "epic".to_string() } else { "gamerpower".to_string() },
            score,
        });
    }

    Ok(items)
}
