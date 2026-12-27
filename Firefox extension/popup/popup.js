/**
 * LootOps: Clean Card-Style HUD Logic
 */

const loadGameArtwork = (image, game, isSteam) => {
	const wide = game.keyImages?.find(entry => entry.type === "OfferImageWide")?.url;
	const images = [game.imageUrl, game.thumbnailUrl, wide, game.keyImages?.[0]?.url];
	const steamApp = isSteam && (game.storeUrl || game.link)?.match(/^https:\/\/store\.steampowered\.com\/app\/(\d+)(?:[/?#]|$)/);
	if (steamApp) {
		images.push(`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamApp[1]}/header.jpg`);
	}
	const candidates = [...new Set(images.filter(url => typeof url === "string" && /^https:\/\//i.test(url)))];

	const loadNext = () => {
		const next = candidates.shift();
		if (next) {
			image.src = next;
			return;
		}
		image.removeEventListener("error", loadNext);
		image.classList.add("img-placeholder");
		image.src = "logo.png";
	};

	image.addEventListener("error", loadNext);
	loadNext();
};

const renderVault = (games, targetId, isUpcoming = false) => {
	const zone = document.getElementById(targetId);
	if (!zone) return;

	if (!games || games.length === 0) {
		zone.style.display = "none";
		const label = zone.previousElementSibling;
		if (label && label.classList.contains("cat-label")) label.style.display = "none";
		return;
	}

	zone.style.display = "block";
	const label = zone.previousElementSibling;
	if (label && label.classList.contains("cat-label")) label.style.display = "block";
	zone.innerHTML = "";

	games.forEach((game, i) => {
		const rawPrice = (game.price?.totalPrice?.fmtPrice?.originalPrice || (game.originalPrice ? '$' + game.originalPrice : '') || "0").replace(/[^0-9.]/g, '');
		const val = parseFloat(rawPrice) || 0;
		const isHot = val >= 20;
		const priceStr = game.price?.totalPrice?.fmtPrice?.originalPrice || (val > 0 ? `$${val.toFixed(2)}` : "FREE");
		const isSteam = game.isSteam || (game.storeName && game.storeName.toLowerCase().includes("steam"));
		const platform = isSteam ? "STEAM" : "EPIC";
		const endT = isUpcoming ? (game.promotionStart || game.startDate) : (game.promotionEnd || game.endDate);
		const tid = `t-${targetId}-${i}`;

		let url = game.storeUrl || game.link;
		if (!url) {
			const slug = game.catalogNs?.mappings?.[0]?.pageSlug || game.productSlug || game.urlSlug;
			url = `https://store.epicgames.com/${game.offerType === "BUNDLE" ? "bundles/" : "p/"}${slug}`;
		}

		const panel = document.createElement("a");
		panel.className = "loot-panel";
		panel.href = url;

		panel.innerHTML = `
			<div class="img-box">
				<img class="img-actual" alt="">
				<div class="badge-layer">
					<div class="chip">${platform}</div>
					${isHot ? '<div class="chip hot-chip">HOT</div>' : ''}
				</div>
			</div>
			<div class="loot-content">
				<div class="loot-title">${game.title}</div>
				<div class="loot-stats">
					<div class="timer-group">
						<span class="timer-tag">${isUpcoming ? 'Unlocks' : 'Expires'}:</span>
						<span id="${tid}" class="timer-tick">--:--:--</span>
					</div>
					<div class="price-pill">${priceStr}</div>
				</div>
			</div>
			<button class="quick-share" data-title="${game.title}" data-url="${url}" title="Share Deal">
				<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
			</button>
		`;

		loadGameArtwork(panel.querySelector(".img-actual"), game, isSteam);

		// Timer Logic
		const el = panel.querySelector("#" + tid);
		if (endT) {
			const target = new Date(endT).getTime();
			const tick = () => {
				const now = Date.now();
				const dist = target - now;
				if (!el) return;

				if (dist < 0) {
					el.innerText = isUpcoming ? "GO LIVE" : "ENDED";
					el.className = "timer-tick";
					return;
				}

				const d = Math.floor(dist / 86400000);
				const h = Math.floor((dist % 86400000) / 3600000);
				const m = Math.floor((dist % 3600000) / 60000);
				const s = Math.floor((dist % 60000) / 1000);

				if (!isUpcoming) {
					if (dist < 3600000) el.className = "timer-tick urgent";
					else if (dist < 86400000) el.className = "timer-tick expiring";
				}

				if (d > 0) el.innerText = `${d}D ${h}H`;
				else el.innerText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
			};
			tick();
			setInterval(tick, 1000);
		} else if (game.isSteam) {
			if (el) el.innerText = "LIMITED TIME";
		}

		// Share Event
		panel.querySelector('.quick-share').addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			const btn = e.currentTarget;
			const text = `FREE GAME! ${btn.dataset.title} is currently 100% free: ${btn.dataset.url}`;
			navigator.clipboard.writeText(text).then(() => {
				const old = btn.innerHTML;
				btn.innerText = "✓";
				setTimeout(() => {
					btn.innerHTML = old;
				}, 1500);
			});
		});

		panel.onclick = (e) => {
			if (e.target.closest('.quick-share')) return;
			e.preventDefault();
			chrome.tabs.create({ url, active: true });
		};

		zone.appendChild(panel);
	});
};

const applyTheme = (theme) => {
	let isDark = false;
	if (theme === 'dark') {
		isDark = true;
	} else if (theme === 'light') {
		isDark = false;
	} else {
		// 'system' default: match user's OS / browser color scheme
		isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
	}

	if (isDark) {
		document.body.classList.add("dark-mode");
		document.body.classList.remove("light-mode");
	} else {
		document.body.classList.add("light-mode");
		document.body.classList.remove("dark-mode");
	}
};

const setupSystem = () => {
	const pnl = document.getElementById("sys-pnl");
	const open = document.getElementById("gear-open");
	const close = document.getElementById("gear-close");
	const sync = document.getElementById("sync-btn");
	const themeSelect = document.getElementById("theme-select");

	if (open && pnl) open.onclick = () => pnl.classList.add("active");
	if (close && pnl) close.onclick = () => pnl.classList.remove("active");

	const sws = {
		notifications: document.getElementById("sw-notif"),
		showBadge: document.getElementById("sw-badge")
	};

	chrome.storage.local.get(["settings"]).then(res => {
		const s = res.settings || { theme: "system", notifications: true, showBadge: true };
		const currentTheme = s.theme || (s.lightMode === false ? "dark" : (s.lightMode === true ? "light" : "system"));
		s.theme = currentTheme;

		applyTheme(currentTheme);

		if (themeSelect) {
			themeSelect.value = currentTheme;
			themeSelect.onchange = (e) => {
				const val = e.target.value;
				s.theme = val;
				applyTheme(val);
				chrome.storage.local.set({ settings: s });
			};
		}

		Object.keys(sws).forEach(k => {
			if (!sws[k]) return;
			const isChecked = !!s[k];
			if (isChecked) sws[k].classList.add("on");
			else sws[k].classList.remove("on");

			sws[k].onclick = () => {
				sws[k].classList.toggle("on");
				const on = sws[k].classList.contains("on");
				s[k] = on;

				if (k === 'showBadge') {
					if (on) {
						chrome.action.setBadgeBackgroundColor({ color: "#15803D" });
						if (typeof chrome.action.setBadgeTextColor === "function") {
							chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
						}
						chrome.runtime.sendMessage("currentGames").then(data => {
							const cnt = data?.currentGames?.length || 0;
							chrome.action.setBadgeText({ text: cnt > 0 ? String(cnt) : "NEW" });
						}).catch(() => {
							chrome.action.setBadgeText({ text: "NEW" });
						});
					} else {
						chrome.action.setBadgeText({ text: "" });
					}
				}
				chrome.storage.local.set({ settings: s });
			};
		});
	});

	if (sync) {
		sync.onclick = () => {
			const span = sync.querySelector("span");
			if (span) span.innerText = "SYNCING...";
			chrome.runtime.sendMessage("forceRefresh").then(() => {
				setTimeout(() => window.location.reload(), 1000);
			});
		};
	}
};

// Listen to system OS theme changes dynamically when set to follow system
if (window.matchMedia) {
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
		chrome.storage.local.get(["settings"]).then(res => {
			const s = res.settings || {};
			if (!s.theme || s.theme === 'system') {
				applyTheme('system');
			}
		});
	});
}

// Execution
chrome.runtime.sendMessage("currentGames").then(data => {
	if (!data) return;
	renderVault(data.currentGames, "loot-active", false);
	renderVault(data.upcomingGames, "loot-upcoming", true);

	if (data.currentGames) {
		const total = data.currentGames.reduce((acc, g) => {
			const raw = (g.price?.totalPrice?.fmtPrice?.originalPrice || (g.originalPrice ? '$' + g.originalPrice : '') || "0").replace(/[^0-9.]/g, '');
			const p = parseFloat(raw) || 0;
			return acc + p;
		}, 0);
		const pill = document.getElementById("savings-pill");
		if (pill) pill.innerText = `SAVED $${total.toFixed(2)}`;

		chrome.storage.local.get(["settings"]).then(res => {
			const s = res.settings || { showBadge: true };
			if (s.showBadge !== false) {
				const count = data.currentGames.length;
				chrome.action.setBadgeBackgroundColor({ color: "#15803D" });
				if (typeof chrome.action.setBadgeTextColor === "function") {
					chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
				}
				chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
			} else {
				chrome.action.setBadgeText({ text: "" });
			}
		});
	}
});

// Open external links (lootops.me, stores) in Chrome tabs
document.addEventListener("click", (e) => {
	const a = e.target.closest("a");
	if (a && a.href && (a.href.startsWith("http://") || a.href.startsWith("https://"))) {
		e.preventDefault();
		chrome.tabs.create({ url: a.href, active: true });
	}
});

setupSystem();
