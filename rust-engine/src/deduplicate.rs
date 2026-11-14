use crate::models::GameItem;
use regex::Regex;
use std::collections::HashMap;
use std::sync::OnceLock;

static GIVEAWAY_RE: OnceLock<Regex> = OnceLock::new();
static PLATFORM_RE: OnceLock<Regex> = OnceLock::new();
static SUBTITLE_PACKS_RE: OnceLock<Regex> = OnceLock::new();
static DASH_PACKS_RE: OnceLock<Regex> = OnceLock::new();
static BUNDLE_PACKS_RE: OnceLock<Regex> = OnceLock::new();
static EDITION_RE: OnceLock<Regex> = OnceLock::new();
static STEAM_APP_RE: OnceLock<Regex> = OnceLock::new();
static EPIC_SLUG_RE: OnceLock<Regex> = OnceLock::new();

/// Normalizes game titles so minor formatting differences, punctuation,
/// and edition aliases resolve to the same unique canonical key.
pub fn normalize_title_for_deduplication(title: &str) -> String {
    if title.trim().is_empty() {
        return String::new();
    }
    let mut t = title.trim().to_string();

    // 1. Strip common giveaway tags and platform suffixes
    let giveaway_re = GIVEAWAY_RE.get_or_init(|| Regex::new(r"(?i)\s*Giveaway\s*$").unwrap());
    t = giveaway_re.replace_all(&t, "").to_string();

    let platform_re = PLATFORM_RE.get_or_init(|| {
        Regex::new(r"(?i)\s*[\(\[](?:Epic Games Store|Epic Games|Steam|GOG|PC|Playstation|Xbox|Key|Beta|Playtest)[\)\]]\s*").unwrap()
    });
    t = platform_re.replace_all(&t, " ").to_string();

    // 2. Strip subtitle packs/bundles/DLC/editions after colon, hyphen, en-dash, or em-dash
    let subtitle_re = SUBTITLE_PACKS_RE.get_or_init(|| {
        Regex::new(r"(?i)[:–—]\s*.*(?:Pack|Bundle|DLC|Key|Add-?on|Skin|Skins|Decal|Chest|Content|Item|Items|Helmet|Emblem|Edition|Version|Bonus|Pass|Expansion).*$").unwrap()
    });
    t = subtitle_re.replace_all(&t, "").to_string();

    let dash_re = DASH_PACKS_RE.get_or_init(|| {
        Regex::new(r"(?i)\s*-\s*.*(?:Pack|Bundle|DLC|Key|Add-?on|Skin|Skins|Decal|Chest|Content|Item|Items|Helmet|Emblem|Edition|Version|Bonus|Pass|Expansion).*$").unwrap()
    });
    t = dash_re.replace_all(&t, "").to_string();

    let bundle_re = BUNDLE_PACKS_RE.get_or_init(|| {
        Regex::new(r"(?i)\s+(?:Vehicle|Soldier|Weapons?)\s+(?:Bundle|Pack).*$").unwrap()
    });
    t = bundle_re.replace_all(&t, "").to_string();

    // 3. Strip standalone edition keywords
    let edition_re = EDITION_RE.get_or_init(|| {
        Regex::new(r"(?i)\b(?:Super\s+)?(?:Deluxe|Ultimate|Standard|Gold|Complete|Definitive|Enhanced|Collector's?|Special|Remastered|Anniversary|Legacy|Director's?\s+Cut|Game\s+of\s+the\s+Year|GOTY|Premium|Master|Digital)\s*(?:Edition|Version|Upgrade)?\b").unwrap()
    });
    t = edition_re.replace_all(&t, "").to_string();

    // 4. Return normalized alphanumeric lowercase key
    t.to_lowercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect()
}

pub fn is_same_store_offer(a: &GameItem, b: &GameItem) -> bool {
    if !a.id.is_empty() && a.id == b.id {
        return true;
    }

    let steam_re = STEAM_APP_RE.get_or_init(|| Regex::new(r"/app/(\d+)").unwrap());
    if let (Some(cap_a), Some(cap_b)) = (steam_re.captures(&a.store_url), steam_re.captures(&b.store_url)) {
        if cap_a[1] == cap_b[1] {
            return true;
        }
    }

    let epic_re = EPIC_SLUG_RE.get_or_init(|| Regex::new(r"/p/([^/?#]+)").unwrap());
    if let (Some(cap_a), Some(cap_b)) = (epic_re.captures(&a.store_url), epic_re.captures(&b.store_url)) {
        if cap_a[1].to_lowercase() == cap_b[1].to_lowercase() {
            return true;
        }
    }

    false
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

    // 2. If both are giveaways or both are free to play, prefer direct official stores over third-party
    if (new_item.is_giveaway && current_item.is_giveaway) || (new_item.is_free_to_play && current_item.is_free_to_play) {
        let new_tier = get_store_priority(&new_item.store_name);
        let curr_tier = get_store_priority(&current_item.store_name);
        if new_tier != curr_tier {
            return new_tier > curr_tier;
        }
        let price_diff = new_item.original_price - current_item.original_price;
        if price_diff.abs() > 0.01 {
            return price_diff > 0.0;
        }
        return new_item.score > current_item.score;
    }

    // 3. Free to Play beats upcoming and paid deals
    if new_item.is_free_to_play && current_item.is_upcoming {
        return true;
    }
    if current_item.is_free_to_play && new_item.is_upcoming {
        return false;
    }

    // 4. Upcoming free game beats standard paid deals
    if new_item.is_upcoming && !current_item.is_upcoming {
        return true;
    }
    if !new_item.is_upcoming && current_item.is_upcoming {
        return false;
    }

    // 5. For paid deals, compare prices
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
        if key.is_empty() {
            continue;
        }

        let mut matched_key: Option<String> = None;
        if map.contains_key(&key) {
            matched_key = Some(key.clone());
        } else {
            for (existing_key, existing_item) in map.iter() {
                if is_same_store_offer(&item, existing_item) {
                    matched_key = Some(existing_key.clone());
                    break;
                }
                if (item.is_giveaway && existing_item.is_giveaway) || (item.is_free_to_play && existing_item.is_free_to_play) {
                    if key.starts_with(existing_key) || existing_key.starts_with(&key) {
                        matched_key = Some(existing_key.clone());
                        break;
                    }
                }
            }
        }

        if let Some(existing_key) = matched_key {
            let existing = map.get_mut(&existing_key).unwrap();
            if is_better_deal(&item, existing) {
                if item.promotion_end.is_none() && existing.promotion_end.is_some() {
                    item.promotion_end = existing.promotion_end.clone();
                }
                if item.promotion_start.is_none() && existing.promotion_start.is_some() {
                    item.promotion_start = existing.promotion_start.clone();
                }
                if item.description.is_none() && existing.description.is_some() {
                    item.description = existing.description.clone();
                }
                item.original_price = item.original_price.max(existing.original_price);
                *existing = item;
            } else {
                existing.original_price = existing.original_price.max(item.original_price);
                if existing.promotion_end.is_none() && item.promotion_end.is_some() {
                    existing.promotion_end = item.promotion_end;
                }
                if existing.promotion_start.is_none() && item.promotion_start.is_some() {
                    existing.promotion_start = item.promotion_start;
                }
                if existing.description.is_none() && item.description.is_some() {
                    existing.description = item.description;
                }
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
            "cyberpunk2077"
        );
        assert_eq!(
            normalize_title_for_deduplication("The Witcher 3: Wild Hunt - Game of the Year Edition!"),
            "thewitcher3"
        );
        assert_eq!(
            normalize_title_for_deduplication("Fallout 4 (Standard Edition)"),
            "fallout4"
        );
        assert_eq!(
            normalize_title_for_deduplication("Idle Champions of the Forgotten Realms: Morte's Renown Pack"),
            "idlechampionsoftheforgottenrealms"
        );
        assert_eq!(
            normalize_title_for_deduplication("Idle Champions of the Forgotten Realms"),
            "idlechampionsoftheforgottenrealms"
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
            title: "Idle Champions of the Forgotten Realms: Morte's Renown Pack".into(),
            description: None,
            image_url: "".into(),
            store_name: "Other".into(),
            store_url: "https://gamerpower.com/idle".into(),
            game_type: "giveaway".into(),
            original_price: 100.0,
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
            score: 80,
        };

        let item2 = GameItem {
            id: "2".into(),
            title: "Idle Champions of the Forgotten Realms".into(),
            description: None,
            image_url: "".into(),
            store_name: "Epic Games Store".into(),
            store_url: "https://store.epicgames.com/p/idle-champions".into(),
            game_type: "giveaway".into(),
            original_price: 19.99,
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
            source: "epic".into(),
            score: 95,
        };

        let result = deduplicate_games(vec![item1, item2]);
        assert_eq!(result.len(), 1);
        assert_eq!(result[0].store_name, "Epic Games Store");
        assert_eq!(result[0].original_price, 100.0);
    }
}
