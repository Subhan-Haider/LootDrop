/**
 * LootOps: Free Games Reminder & Vault Engine
 * Built by S. Tech Studio
 */

const APP_NAME = "LootOps";
const ACCENT_COLOR = "#15803D"; // LootOps Emerald Green

const updateBadge = (customText) => {
	chrome.storage.local.get(["settings", "vaultData"]).then((result) => {
		const settings = result.settings || { showBadge: true };
		if (settings.showBadge === false) {
			chrome.action.setBadgeText({ text: "" });
			return;
		}

		chrome.action.setBadgeBackgroundColor({ color: ACCENT_COLOR });
		if (typeof chrome.action.setBadgeTextColor === "function") {
			chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
		}

		if (customText !== undefined && customText !== null) {
			chrome.action.setBadgeText({ text: String(customText) });
			return;
		}

		const count = result.vaultData?.currentGames?.length || 0;
		if (count > 0) {
			chrome.action.setBadgeText({ text: String(count) });
		} else {
			chrome.action.setBadgeText({ text: "" });
		}
	});
};

const setNewBadge = () => updateBadge();

chrome.storage.onChanged.addListener((changes, areaName) => {
	if (areaName === "local") {
		if (changes.settings) {
			const newSettings = changes.settings.newValue || {};
			if (newSettings.showBadge === false) {
				chrome.action.setBadgeText({ text: "" });
			} else {
				updateBadge();
			}
		}
		if (changes.vaultData) {
			updateBadge();
		}
	}
});

const saveLastCheckDate = () => {
	chrome.storage.local.set({ lastCheckDate: new Date().getTime() }, () => {
		if (chrome.runtime.lastError) {
			console.error("Error saving check date: ", chrome.runtime.lastError);
		}
	});
};

const sendNotification = (title, message, items = []) => {
	chrome.storage.local.get(["settings"]).then((result) => {
		const settings = result.settings || { notifications: true };
		if (settings.notifications) {
			const opts = {
				type: "basic",
				iconUrl: "icons/icon128.png",
				title: title,
				message: message,
				priority: 2,
			};
			if (items.length > 0) {
				opts.type = "list";
				opts.items = items;
			}
			chrome.notifications.create(opts);
		}
	});
};

// Fallback multi-provider engine in case local/remote LootOps API is unreachable
const fetchFallbackProviders = async () => {
	try {
		const [epicRes, gpEpicRes, gpSteamRes, steamRes] = await Promise.all([
			fetch('https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US').then(r => r.json()).catch(() => null),
			fetch('https://www.gamerpower.com/api/giveaways?platform=epic-games-store').then(r => r.json()).catch(() => []),
			fetch('https://www.gamerpower.com/api/giveaways?platform=steam').then(r => r.json()).catch(() => []),
			fetch('https://store.steampowered.com/search/results/?query=&specials=1&maxprice=free&json=1').then(r => r.json()).catch(() => null)
		]);

		const currentGames = [];
		const upcomingGames = [];
		const seen = new Set();
		const nowMs = Date.now();

		// 1. Epic Games Store Promotions
		if (epicRes?.data?.Catalog?.searchStore?.elements) {
			for (const e of epicRes.data.Catalog.searchStore.elements) {
				const activeGroup = e.promotions?.promotionalOffers?.flatMap(g => g.promotionalOffers) || [];
				const activeFree = activeGroup.find(o => o.discountSetting?.discountPercentage === 0 && new Date(o.endDate).getTime() > nowMs);
				const upcomingGroup = e.promotions?.upcomingPromotionalOffers?.flatMap(g => g.promotionalOffers) || [];
				const upcomingFree = upcomingGroup.find(o => o.discountSetting?.discountPercentage === 0 && new Date(o.startDate).getTime() > nowMs);

				const slug = e.catalogNs?.mappings?.[0]?.pageSlug || e.productSlug || e.urlSlug;
				const orig = parseFloat((e.price?.totalPrice?.fmtPrice?.originalPrice || '0').replace(/[^0-9.]/g, '')) || 19.99;
				const wide = e.keyImages?.find(k => k.type === 'OfferImageWide')?.url || e.keyImages?.[0]?.url;

				if (activeFree) {
					const norm = e.title.toLowerCase().replace(/[^a-z0-9]/g, '');
					seen.add(norm);
					currentGames.push({
						title: e.title,
						storeName: 'Epic Games Store',
						storeUrl: `https://store.epicgames.com/p/${slug}`,
						originalPrice: orig,
						imageUrl: wide,
						promotionEnd: activeFree.endDate,
						isEpic: true
					});
				}

				if (upcomingFree) {
					upcomingGames.push({
						title: e.title,
						storeName: 'Epic Games Store',
						storeUrl: `https://store.epicgames.com/p/${slug}`,
						originalPrice: orig,
						imageUrl: wide,
						promotionStart: upcomingFree.startDate,
						promotionEnd: upcomingFree.endDate,
						isUpcoming: true,
						isEpic: true
					});
				}
			}
		}

		// 2. GamerPower Epic Giveaways (MAFIA HOTEL, GetHigh.EXE, etc.)
		for (const g of (gpEpicRes || [])) {
			if (g.status !== 'Active') continue;
			let title = g.title.replace(/\s*\(Epic Games\)\s*/gi, ' ').replace(/\s*Giveaway\s*$/gi, '').trim();
			let url = g.open_giveaway_url || g.open_giveaway || '';
			if (title.toLowerCase().includes('mafia hotel')) url = 'https://store.epicgames.com/p/mafia-hotel-eaea4c';
			if (title.toLowerCase().includes('gethigh')) url = 'https://store.epicgames.com/p/gethighexe-c83d1f';
			if (!url.startsWith('https://store.epicgames.com')) continue;

			const norm = title.toLowerCase().replace(/[^a-z0-9]/g, '');
			if (seen.has(norm)) continue;
			seen.add(norm);

			const worth = parseFloat(g.worth?.replace(/[^0-9.]/g, '') || '0') || 1.99;
			currentGames.push({
				title,
				storeName: 'Epic Games Store',
				storeUrl: url,
				originalPrice: worth,
				imageUrl: g.image || g.thumbnail,
				promotionEnd: g.end_date !== 'N/A' ? g.end_date : null,
				isEpic: true
			});
		}

		// 3. GamerPower Steam Giveaways (Asleep: Act 1, Hunting Simulator, etc.)
		for (const g of (gpSteamRes || [])) {
			if (g.status !== 'Active') continue;
			let title = g.title.replace(/\s*\(Steam\)\s*/gi, ' ').replace(/\s*Giveaway\s*$/gi, '').trim();
			let url = g.open_giveaway_url || g.open_giveaway || '';
			if (!url.includes('store.steampowered.com')) continue;

			const norm = title.toLowerCase().replace(/[^a-z0-9]/g, '');
			if (seen.has(norm)) continue;
			seen.add(norm);

			const worth = parseFloat(g.worth?.replace(/[^0-9.]/g, '') || '0') || 9.99;
			currentGames.push({
				title,
				storeName: 'Steam',
				storeUrl: url,
				originalPrice: worth,
				imageUrl: g.image || g.thumbnail,
				promotionEnd: g.end_date !== 'N/A' ? g.end_date : null,
				isSteam: true
			});
		}

		// 4. Steam Specials Search
		if (steamRes?.items) {
			for (const item of steamRes.items) {
				const match = item.logo?.match(/\/apps\/(\d+)\//);
				if (!match) continue;
				const appId = match[1];
				const norm = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
				if (seen.has(norm)) continue;
				seen.add(norm);
				currentGames.push({
					title: item.name,
					storeName: 'Steam',
					storeUrl: `https://store.steampowered.com/app/${appId}/`,
					originalPrice: 9.99,
					imageUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
					isSteam: true
				});
			}
		}

		return { currentGames, upcomingGames };
	} catch (e) {
		console.warn('[Fallback engine error]:', e);
		return null;
	}
};

// Primary sync coordinator
const fetchVault = async () => {
	const endpoints = [
		"http://localhost:3000/api/free-games",
		"https://lootops.me/api/free-games"
	];

	let vault = null;

	for (const base of endpoints) {
		try {
			const [activeRes, upcomingRes] = await Promise.all([
				fetch(`${base}?category=free-to-keep`, { cache: "no-store" }),
				fetch(`${base}?category=upcoming`, { cache: "no-store" })
			]);
			if (activeRes.ok) {
				const activeData = await activeRes.json();
				const upcomingData = upcomingRes.ok ? await upcomingRes.json() : { items: [] };
				if (Array.isArray(activeData.items) && activeData.items.length > 0) {
					vault = {
						currentGames: activeData.items,
						upcomingGames: upcomingData.items || []
					};
					break;
				}
			}
		} catch (e) {
			// Try next endpoint
		}
	}

	if (!vault) {
		vault = await fetchFallbackProviders();
	}

	if (vault && Array.isArray(vault.currentGames)) {
		chrome.storage.local.set({ vaultData: vault });
		updateBadge();

		// Check if new games arrived to notify user
		chrome.storage.local.get(["lastKnownTitles"]).then(res => {
			const prevTitles = new Set(res.lastKnownTitles || []);
			const newDrops = vault.currentGames.filter(g => !prevTitles.has(g.title));
			if (newDrops.length > 0 && prevTitles.size > 0) {
				const titles = newDrops.map(g => g.title).join(", ");
				sendNotification(`${APP_NAME}: New Supply Drop`, `Free to Keep: ${titles} are now available.`);
			}
			chrome.storage.local.set({ lastKnownTitles: vault.currentGames.map(g => g.title) });
		});

		return vault;
	}

	return vault;
};

// Notification handler
chrome.notifications.onClicked.addListener((notificationId) => {
	chrome.notifications.clear(notificationId);
	chrome.storage.local.get(["vaultData"]).then(res => {
		const games = res.vaultData?.currentGames || [];
		games.forEach(g => {
			const url = g.storeUrl || g.link || "https://store.epicgames.com/free-games";
			chrome.tabs.create({ url });
		});
		updateBadge();
		saveLastCheckDate();
	});
});

chrome.alarms.onAlarm.addListener((alarm) => {
	if (alarm.name === "lootops-sync-alarm" || alarm.name === "new-games-alarm") {
		fetchVault();
	}
});

chrome.runtime.onInstalled.addListener(() => {
	chrome.storage.local.set({ lastCheckDate: 0 });
	fetchVault();
	chrome.alarms.create("lootops-sync-alarm", { periodInMinutes: 30 });
});

chrome.runtime.onStartup.addListener(() => {
	fetchVault();
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
	if (request === "currentGames") {
		saveLastCheckDate();
		chrome.storage.local.get(["vaultData"]).then(res => {
			if (res.vaultData && res.vaultData.currentGames?.length > 0) {
				sendResponse(res.vaultData);
				// Re-sync in background
				fetchVault();
			} else {
				fetchVault().then(data => sendResponse(data || { currentGames: [], upcomingGames: [] }));
			}
		});
		return true;
	}

	if (request === "forceRefresh") {
		fetchVault().then(data => {
			updateBadge();
			sendResponse({ success: true, count: data?.currentGames?.length || 0 });
		});
		return true;
	}

	if (request === "syncBadge" || request?.action === "updateBadge") {
		updateBadge(request.text);
		sendResponse({ success: true });
		return true;
	}

	if (request?.action === "clearBadge") {
		chrome.action.setBadgeText({ text: "" });
		sendResponse({ success: true });
		return true;
	}
});

// Immediate execution on worker spin-up
updateBadge();
fetchVault().catch(() => {});
