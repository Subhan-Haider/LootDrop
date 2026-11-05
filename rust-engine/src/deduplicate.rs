use crate::models::GameItem;
use regex::Regex;
use std::collections::HashMap;
use std::sync::OnceLock;

static EDITION_REGEXES: OnceLock<Vec<(Regex, &'static str)>> = OnceLock::new();

fn get_edition_regexes() -> &'static Vec<(Regex, &'static str)> {
    EDITION_REGEXES.get_or_init(|| {
        vec![
            (Regex::new(r"(?i)\b(deluxe\s+edition|deluxe)\b").unwrap(), "deluxe"),
            (Regex::new(r"(?i)\b(ultimate\s+edition|ultimate)\b").unwrap(), "ultimate"),
            (Regex::new(r"(?i)\b(standard\s+edition|standard)\b").unwrap(), "standard"),
            (Regex::new(r"(?i)\b(game\s+of\s+the\s+year\s+edition|goty\s+edition|goty)\b").unwrap(), "goty"),
            (Regex::new(r"(?i)\b(gold\s+edition|gold)\b").unwrap(), "gold"),
            (Regex::new(r"(?i)\b(complete\s+edition|complete)\b").unwrap(), "complete"),
            (Regex::new(r"(?i)\b(definitive\s+edition|definitive)\b").unwrap(), "definitive"),
            (Regex::new(r"(?i)\b(enhanced\s+edition|enhanced)\b").unwrap(), "enhanced"),
        ]
    })
}

/// Normalizes game titles so minor formatting differences, punctuation,
/// and edition aliases resolve to the same unique canonical key.
pub fn normalize_title_for_deduplication(title: &str) -> String {
    let mut normalized = title.to_lowercase();
    for (re, replacement) in get_edition_regexes() {
        normalized = re.replace_all(&normalized, *replacement).to_string();
    }

    normalized
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect()
}

pub fn get_store_priority(store_name: &str) -> i32 {
    match store_name {
        "Steam" => 10,
        "Epic Games Store" | "Epic Games" => 9,
        "GOG" => 8,
        "Humble Store" => 7,
        "GreenManGaming" => 7,
        "Fanatical" => 6,
        "Gamesplanet" => 5,
        _ => 1,
    }
}

pub fn calculate_deal_score(item: &GameItem) -> i32 {
    let mut score = 50;

    if item.is_giveaway {
        score += 40;
    }

    if item.discount_percent >= 80 {
        score += 25;
    } else if item.discount_percent >= 50 {
        score += 15;
    } else if item.discount_percent >= 25 {
        score += 5;
    }

    if let Some(hist_low) = item.historical_low {
        if item.current_price <= hist_low {
            score += 15;
        }
    }

    score += get_store_priority(&item.store_name);

    if item.is_ending_soon {
        score += 5;
    }

    score.clamp(0, 100)
}

pub fn is_better_deal(new_item: &GameItem, current_item: &GameItem) -> bool {
    // 1. Giveaways always win over paid deals or upcoming
    if new_item.is_giveaway && !current_item.is_giveaway {
        return true;
    }
    if !new_item.is_giveaway && current_item.is_giveaway {
        return false;
    }

    // 2. If both are giveaways, prefer direct official stores over third-party
    if new_item.is_giveaway && current_item.is_giveaway {
        let new_tier = get_store_priority(&new_item.store_name);
        let curr_tier = get_store_priority(&current_item.store_name);
        if new_tier != curr_tier {
            return new_tier > curr_tier;
        }
        return new_item.score > current_item.score;
    }

    // 3. Upcoming free game beats standard paid deals
    if new_item.is_upcoming && !current_item.is_upcoming {
        return true;
    }
    if !new_item.is_upcoming && current_item.is_upcoming {
        return false;
    }

    // 4. For paid deals, compare prices
    let price_diff = current_item.current_price - new_item.current_price;

    // If one is noticeably cheaper (> 50 cents), the lower price wins
    if price_diff > 0.5 {
        return true;
    }
    if price_diff < -0.5 {
        return false;
    }

    // If prices are virtually the same (within 50 cents), prefer reputable major store
    let new_tier = get_store_priority(&new_item.store_name);
    let curr_tier = get_store_priority(&current_item.store_name);
    if new_tier != curr_tier {
        return new_tier > curr_tier;
    }

    // If same store tier, prefer higher discount percentage
    if new_item.discount_percent != current_item.discount_percent {
        return new_item.discount_percent > current_item.discount_percent;
    }

    // Higher deal score wins
    new_item.score > current_item.score
}

pub fn deduplicate_games(items: Vec<GameItem>) -> Vec<GameItem> {
    let mut map: HashMap<String, GameItem> = HashMap::with_capacity(items.len());

    for mut item in items {
        item.score = calculate_deal_score(&item);
        let key = normalize_title_for_deduplication(&item.title);

        if let Some(existing) = map.get_mut(&key) {
            if is_better_deal(&item, existing) {
                // Preserve useful metadata like promotion_end if new item lacks it
                if item.promotion_end.is_none() && existing.promotion_end.is_some() {
                    item.promotion_end = existing.promotion_end.clone();
                }
                *existing = item;
            }
        } else {
            map.insert(key, item);
        }
    }

    let mut result: Vec<GameItem> = map.into_values().collect();
    // Sort official store free games (Steam & Epic) together in one place at the top, then by score descending
    result.sort_by(|a, b| {
        let a_is_official = if a.is_giveaway && (a.store_name == "Steam" || a.store_name == "Epic Games Store") { 1 } else { 0 };
        let b_is_official = if b.is_giveaway && (b.store_name == "Steam" || b.store_name == "Epic Games Store") { 1 } else { 0 };
        if a_is_official != b_is_official {
            return b_is_official.cmp(&a_is_official);
        }
        b.score.cmp(&a.score)
    });
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_title_normalization() {
        assert_eq!(
            normalize_title_for_deduplication("Cyberpunk 2077: Deluxe Edition"),
            "cyberpunk2077deluxe"
        );
        assert_eq!(
            normalize_title_for_deduplication("The Witcher 3: Wild Hunt - Game of the Year Edition!"),
            "thewitcher3wildhuntgoty"
        );
        assert_eq!(
            normalize_title_for_deduplication("Fallout 4 (Standard Edition)"),
            "fallout4standard"
        );
    }

    #[test]
    fn test_store_priority() {
        assert!(get_store_priority("Steam") > get_store_priority("Epic Games Store"));
        assert!(get_store_priority("Epic Games Store") > get_store_priority("GOG"));
        assert!(get_store_priority("GOG") > get_store_priority("Other"));
    }

    #[test]
    fn test_giveaway_deduplication() {
        let item1 = GameItem {
            id: "1".into(),
            title: "Borderlands 3 Deluxe".into(),
            description: None,
            image_url: "".into(),
            store_name: "Other".into(),
            store_url: "".into(),
            game_type: "giveaway".into(),
            original_price: 59.99,
            current_price: 0.0,
            currency: "USD".into(),
            discount_percent: 100,
            promotion_start: None,
            promotion_end: None,
            historical_low: None,
            historical_low_currency: None,
            is_giveaway: true,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: "".into(),
            source: "gamerpower".into(),
            score: 0,
        };

        let item2 = GameItem {
            id: "2".into(),
            title: "Borderlands 3 Deluxe Edition".into(),
            description: None,
            image_url: "".into(),
            store_name: "Steam".into(),
            store_url: "".into(),
            game_type: "giveaway".into(),
            original_price: 59.99,
            current_price: 0.0,
            currency: "USD".into(),
            discount_percent: 100,
            promotion_start: None,
            promotion_end: None,
            historical_low: None,
            historical_low_currency: None,
            is_giveaway: true,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: "".into(),
            source: "steam".into(),
            score: 0,
        };

        let result = deduplicate_games(vec![item1, item2]);
        assert_eq!(result.len(), 1);
        assert_eq!(result[0].store_name, "Steam");
    }
}
