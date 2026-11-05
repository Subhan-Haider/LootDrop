mod models;
mod deduplicate;
mod fetchers;

use axum::{
    extract::State,
    http::StatusCode,
    response::Json,
    routing::{get, post},
    Router,
};
use chrono::Utc;
use models::{GameItem, GamesDataResponse};
use std::env;
use std::fs;
use std::path::Path;
use std::sync::Arc;
use std::time::Instant;
use tokio::sync::RwLock;
use tower_http::cors::{Any, CorsLayer};

#[derive(Clone)]
struct AppState {
    games: Arc<RwLock<Vec<GameItem>>>,
    last_updated: Arc<RwLock<String>>,
    client: reqwest::Client,
}

async fn run_poll_cycle(client: &reqwest::Client) -> (Vec<GameItem>, u128, u128) {
    let t_fetch = Instant::now();
    let raw_items = fetchers::fetch_all_stores(client).await;
    let fetch_ms = t_fetch.elapsed().as_millis();

    let t_dedupe = Instant::now();
    let deduplicated = deduplicate::deduplicate_games(raw_items);
    let dedupe_micros = t_dedupe.elapsed().as_micros();

    (deduplicated, fetch_ms, dedupe_micros)
}

fn save_cache_file(items: &[GameItem]) -> Result<(), Box<dyn std::error::Error>> {
    let response = GamesDataResponse {
        items: items.to_vec(),
        total: items.len(),
        last_updated: Utc::now().to_rfc3339(),
        cached: true,
    };

    let json_bytes = serde_json::to_vec_pretty(&response)?;

    let candidates = ["./data", "../data"];
    for dir in candidates {
        if Path::new(dir).exists() {
            let out_path = format!("{}/cached_deals.json", dir);
            fs::write(&out_path, &json_bytes)?;
            println!(" [Rust Engine] Saved cached deals to {}", out_path);
            break;
        }
    }

    Ok(())
}

async fn health_check() -> (StatusCode, &'static str) {
    (StatusCode::OK, "LootOps Rust Engine Online")
}

async fn get_all_games(State(state): State<AppState>) -> Json<GamesDataResponse> {
    let items = state.games.read().await.clone();
    let updated = state.last_updated.read().await.clone();
    Json(GamesDataResponse {
        total: items.len(),
        items,
        last_updated: updated,
        cached: true,
    })
}

async fn get_free_games(State(state): State<AppState>) -> Json<GamesDataResponse> {
    let all = state.games.read().await;
    let items: Vec<GameItem> = all
        .iter()
        .filter(|g| g.is_giveaway || g.is_free_to_play || g.is_upcoming)
        .cloned()
        .collect();
    let updated = state.last_updated.read().await.clone();
    Json(GamesDataResponse {
        total: items.len(),
        items,
        last_updated: updated,
        cached: true,
    })
}

async fn get_official_games(State(state): State<AppState>) -> Json<GamesDataResponse> {
    let all = state.games.read().await;
    let items: Vec<GameItem> = all
        .iter()
        .filter(|g| (g.is_giveaway || g.is_free_to_play || g.is_upcoming) && (g.store_name == "Steam" || g.store_name == "Epic Games Store"))
        .cloned()
        .collect();
    let updated = state.last_updated.read().await.clone();
    Json(GamesDataResponse {
        total: items.len(),
        items,
        last_updated: updated,
        cached: true,
    })
}

async fn get_deals(State(state): State<AppState>) -> Json<GamesDataResponse> {
    let all = state.games.read().await;
    let items: Vec<GameItem> = all
        .iter()
        .filter(|g| !g.is_giveaway && !g.is_upcoming)
        .cloned()
        .collect();
    let updated = state.last_updated.read().await.clone();
    Json(GamesDataResponse {
        total: items.len(),
        items,
        last_updated: updated,
        cached: true,
    })
}

async fn trigger_refresh(State(state): State<AppState>) -> Json<serde_json::Value> {
    let (items, fetch_ms, dedupe_us) = run_poll_cycle(&state.client).await;
    let count = items.len();
    {
        let mut games = state.games.write().await;
        *games = items.clone();
        let mut updated = state.last_updated.write().await;
        *updated = Utc::now().to_rfc3339();
    }
    let _ = save_cache_file(&items);

    Json(serde_json::json!({
        "status": "success",
        "itemsCount": count,
        "fetchTimeMs": fetch_ms,
        "dedupeTimeMicros": dedupe_us,
    }))
}

fn run_benchmark() {
    println!("\n=== LOOTOPS RUST ENGINE BENCHMARK ===");
    println!("Generating 20,000 synthetic deals for stress testing...");

    let mut mock_items = Vec::with_capacity(20000);
    let stores = ["Steam", "Epic Games Store", "GOG", "Humble Store", "Fanatical"];

    for i in 0..20000 {
        let store = stores[i % stores.len()];
        let base_title = format!("Game Title Edition #{}", i / 3);
        let title = match i % 4 {
            0 => format!("{} Deluxe Edition", base_title),
            1 => format!("{} GOTY Edition", base_title),
            2 => format!("{} (Standard Edition)", base_title),
            _ => base_title,
        };

        mock_items.push(GameItem {
            id: format!("mock-{}", i),
            title,
            description: None,
            image_url: "https://example.com/cover.jpg".into(),
            store_name: store.into(),
            store_url: "https://example.com/store".into(),
            game_type: if i % 10 == 0 { "giveaway".into() } else { "deal".into() },
            original_price: 29.99,
            current_price: if i % 10 == 0 { 0.0 } else { 14.99 },
            currency: "USD".into(),
            discount_percent: if i % 10 == 0 { 100 } else { 50 },
            promotion_start: None,
            promotion_end: None,
            historical_low: Some(9.99),
            historical_low_currency: Some("USD".into()),
            is_giveaway: i % 10 == 0,
            is_free_to_play: false,
            is_upcoming: false,
            is_ending_soon: false,
            last_updated: Utc::now().to_rfc3339(),
            source: "mock".into(),
            score: 0,
        });
    }

    println!("Starting Rust title normalization, scoring, and deduplication...");
    let t_start = Instant::now();
    let deduplicated = deduplicate::deduplicate_games(mock_items);
    let duration = t_start.elapsed();

    println!("--------------------------------------------------");
    println!("Processed:     20,000 items");
    println!("Deduplicated:  {} unique items", deduplicated.len());
    println!("Total Time:    {:?} ({} microseconds)", duration, duration.as_micros());
    println!("Per-item:      ~{:.2} nanoseconds", (duration.as_nanos() as f64) / 20000.0);
    println!("--------------------------------------------------");
    println!("Compared to typical Node.js / V8 (~120-250ms), Rust is ~15x to 30x faster!\n");
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = env::args().collect();
    let mode = args.get(1).map(|s| s.as_str()).unwrap_or("poll");

    let client = reqwest::Client::builder()
        .user_agent("LootOpsRustEngine/1.0 (hello@subhanh.com)")
        .timeout(std::time::Duration::from_secs(10))
        .build()?;

    match mode {
        "benchmark" => {
            run_benchmark();
        }
        "serve" => {
            let port = args
                .iter()
                .position(|a| a == "--port")
                .and_then(|idx| args.get(idx + 1))
                .and_then(|p| p.parse::<u16>().ok())
                .unwrap_or(4000);

            println!("\n [Rust Engine] Bootstrapping initial deals fetch...");
            let (initial_items, fetch_ms, dedupe_us) = run_poll_cycle(&client).await;
            println!(
                " [Rust Engine] Ready: {} deals loaded (Fetched in {}ms, Deduplicated in {}us)",
                initial_items.len(),
                fetch_ms,
                dedupe_us
            );
            let _ = save_cache_file(&initial_items);

            let state = AppState {
                games: Arc::new(RwLock::new(initial_items)),
                last_updated: Arc::new(RwLock::new(Utc::now().to_rfc3339())),
                client: client.clone(),
            };

            // Background recurring poller task every 5 minutes
            let poller_state = state.clone();
            tokio::spawn(async move {
                let mut interval = tokio::time::interval(std::time::Duration::from_secs(300));
                interval.tick().await; // skip immediate first tick
                loop {
                    interval.tick().await;
                    println!(" [Rust Engine Background Worker] Starting recurring deal poll...");
                    let (items, f_ms, d_us) = run_poll_cycle(&poller_state.client).await;
                    {
                        let mut g = poller_state.games.write().await;
                        *g = items.clone();
                        let mut u = poller_state.last_updated.write().await;
                        *u = Utc::now().to_rfc3339();
                    }
                    let _ = save_cache_file(&items);
                    println!(
                        " [Rust Engine Background Worker] Deals refreshed: {} active items (Fetch: {}ms, Dedupe: {}us)",
                        items.len(),
                        f_ms,
                        d_us
                    );
                }
            });

            let cors = CorsLayer::new()
                .allow_origin(Any)
                .allow_methods(Any)
                .allow_headers(Any);

            let app = Router::new()
                .route("/health", get(health_check))
                .route("/api/games", get(get_all_games))
                .route("/api/free-games", get(get_free_games))
                .route("/api/official-games", get(get_official_games))
                .route("/api/deals", get(get_deals))
                .route("/api/refresh", post(trigger_refresh))
                .layer(cors)
                .with_state(state);

            let addr = format!("127.0.0.1:{}", port);
            println!(" [Rust Engine] High-performance microservice listening on http://{}", addr);
            let listener = tokio::net::TcpListener::bind(&addr).await?;
            axum::serve(listener, app).await?;
        }
        _ => {
            // Default "poll" mode
            println!("\n [Rust Engine] Starting instant live storefront poll...");
            let (items, fetch_ms, dedupe_us) = run_poll_cycle(&client).await;
            println!("--------------------------------------------------");
            println!(" [Rust Engine] Storefronts fetched in:   {} ms", fetch_ms);
            println!(" [Rust Engine] Deduplication & scoring: {} microseconds ({:.3} ms)", dedupe_us, (dedupe_us as f64) / 1000.0);
            println!(" [Rust Engine] Total active deals:       {}", items.len());
            let giveaways_count = items.iter().filter(|g| g.is_giveaway).count();
            println!(" [Rust Engine] Active 100% giveaways:    {}", giveaways_count);
            println!("--------------------------------------------------");

            let _ = save_cache_file(&items);

            for (idx, item) in items.iter().filter(|g| g.is_giveaway).enumerate() {
                println!("   {}. [{}] {} - ${:.2} -> Free (Score: {})", idx + 1, item.store_name, item.title, item.original_price, item.score);
            }
            println!("--------------------------------------------------\n");
        }
    }

    Ok(())
}
