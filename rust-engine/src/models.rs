use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameItem {
    pub id: String,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    pub image_url: String,
    pub store_name: String,
    pub store_url: String,
    pub game_type: String, // "giveaway" | "deal" | "free-to-play"
    pub original_price: f64,
    pub current_price: f64,
    pub currency: String,
    pub discount_percent: i32,
    pub promotion_start: Option<String>,
    pub promotion_end: Option<String>,
    pub historical_low: Option<f64>,
    pub historical_low_currency: Option<String>,
    pub is_giveaway: bool,
    pub is_free_to_play: bool,
    pub is_upcoming: bool,
    pub is_ending_soon: bool,
    pub last_updated: String,
    pub source: String,
    pub score: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GamesDataResponse {
    pub items: Vec<GameItem>,
    pub total: usize,
    pub last_updated: String,
    pub cached: bool,
}

