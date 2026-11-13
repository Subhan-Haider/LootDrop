pub mod epic;
pub mod steam;
pub mod gamerpower;
pub mod cheapshark;

use crate::models::GameItem;

pub async fn fetch_all_stores(client: &reqwest::Client) -> Vec<GameItem> {
    let epic_fut = epic::fetch_epic_promotions(client);
    let steam_fut = steam::fetch_steam_specials(client);
    let steam_fw_fut = steam::fetch_steam_free_weekends(client);
    let gp_fut = gamerpower::fetch_gamerpower_giveaways(client);
    let cs_fut = cheapshark::fetch_cheapshark_deals(client);

    let (epic_res, steam_res, steam_fw_res, gp_res, cs_res) =
        tokio::join!(epic_fut, steam_fut, steam_fw_fut, gp_fut, cs_fut);

    let mut combined = Vec::new();

    match epic_res {
        Ok(items) => combined.extend(items),
        Err(e) => eprintln!("[Rust Engine] Epic fetch error: {}", e),
    }

    match steam_res {
        Ok(items) => combined.extend(items),
        Err(e) => eprintln!("[Rust Engine] Steam fetch error: {}", e),
    }

    match steam_fw_res {
        Ok(items) => combined.extend(items),
        Err(e) => eprintln!("[Rust Engine] Steam Free Weekend fetch error: {}", e),
    }

    match gp_res {
        Ok(items) => combined.extend(items),
        Err(e) => eprintln!("[Rust Engine] GamerPower fetch error: {}", e),
    }

    match cs_res {
        Ok(items) => combined.extend(items),
        Err(e) => eprintln!("[Rust Engine] CheapShark fetch error: {}", e),
    }

    combined
}
