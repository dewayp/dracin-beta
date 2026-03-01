/**
 * app.js - SPA Navigation & UI Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // Basic Elements
    const views = document.querySelectorAll('.view');
    const navItems = document.querySelectorAll('.nav-item');
    const globalLoading = document.getElementById('global-loading');

    // View switching
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetView = item.getAttribute('data-view');

            // Update Active Nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Update Active View
            views.forEach(v => {
                if (v.id === `view-${targetView}`) {
                    v.classList.add('view-active');
                    if (targetView === 'home' && !window.homeLoaded) loadHome();
                    if (targetView === 'platforms' && !window.platformsLoaded) loadPlatforms();
                    if (targetView === 'saved') loadSaved();
                } else {
                    v.classList.remove('view-active');
                }
            });
        });
    });

    const platformSelector = document.getElementById('platform-selector');
    let currentPlatform = 'dramabox'; // default

    // Initialize Platform Selector
    function initPlatformSelector() {
        platformSelector.innerHTML = '';
        window.PLATFORMS.forEach(plat => {
            const opt = document.createElement('option');
            opt.value = plat.id;
            opt.textContent = plat.name;
            platformSelector.appendChild(opt);
        });

        // Set random initial platform
        const randomPlat = window.PLATFORMS[Math.floor(Math.random() * window.PLATFORMS.length)];
        currentPlatform = randomPlat.id;
        platformSelector.value = currentPlatform;

        platformSelector.onchange = (e) => {
            currentPlatform = e.target.value;
            loadHome(true); // reload home with new plat
        };
    }

    initPlatformSelector();

    // --- HOME VIEW ---
    async function loadHome(isReload = false) {
        window.homeLoaded = true;
        const container = document.getElementById('home-platforms-container');

        if (isReload) {
            container.innerHTML = '<div class="spinner" style="margin: 40px auto;"></div>';
        } else {
            container.innerHTML = '';
        }

        // Fetch Data for selected platform
        const items = await window.ApiService.getForYou(currentPlatform);

        if (!items || items.length === 0) {
            container.innerHTML = '<p style="color:#666; padding:40px 20px; text-align:center;">Gagal memuat data platform ini.</p>';
            return;
        }

        // Render Hero using first few items
        renderHero(items);

        // Render Section
        container.innerHTML = '';
        const section = document.createElement('div');
        section.className = 'platform-section';
        const platName = window.PLATFORMS.find(p => p.id === currentPlatform).name;

        section.innerHTML = `
            <div class="section-header">
                <h2>Trending di ${platName}</h2>
                <a href="#" class="view-all" data-plat="${currentPlatform}">Lihat Semua</a>
            </div>
            <div class="h-scroll-list" id="home-list">
                <!-- Cards injected below -->
            </div>
        `;
        container.appendChild(section);

        const list = document.getElementById('home-list');
        items.forEach(item => {
            list.appendChild(createDramaCard(item));
        });

        // Add "More to Explore" or just keep it clean? 
        // Let's add Latest if available
        const latest = await window.ApiService.getLatest(currentPlatform);
        if (latest && latest.length > 0) {
            const latestSection = document.createElement('div');
            latestSection.className = 'platform-section';
            latestSection.innerHTML = `
                <div class="section-header">
                    <h2>Terbaru di ${platName}</h2>
                </div>
                <div class="h-scroll-list" id="home-list-latest"></div>
            `;
            container.appendChild(latestSection);
            const latestList = document.getElementById('home-list-latest');
            latest.forEach(item => {
                latestList.appendChild(createDramaCard(item));
            });
        }
    }

    function renderHero(items) {
        if (!items || items.length === 0) return;
        const top5 = items.slice(0, 5);
        const heroContainer = document.getElementById('hero-carousel');
        heroContainer.innerHTML = '';

        top5.forEach((item, index) => {
            const slide = document.createElement('div');
            slide.className = `hero-slide ${index === 0 ? 'active' : ''}`;
            slide.innerHTML = `
                <img src="${item.cover || 'assets/placeholder.jpg'}" alt="${item.title}" onerror="this.src='./assets/placeholder.jpg'">
                <div class="hero-gradient">
                    <div class="hero-tags">
                        <span>Trending</span>
                        <span>Multi-eps</span>
                    </div>
                    <h2>${item.title}</h2>
                    <button class="btn-primary" onclick="openDetail('${item.id}', '${item.platform}')">Nonton Sekarang</button>
                </div>
            `;
            heroContainer.appendChild(slide);
        });

        // Simple carousel interval
        let current = 0;
        setInterval(() => {
            const slides = heroContainer.querySelectorAll('.hero-slide');
            if (slides.length === 0) return;
            slides[current].classList.remove('active');
            current = (current + 1) % slides.length;
            slides[current].classList.add('active');
        }, 5000);
    }

    function createDramaCard(item) {
        const card = document.createElement('div');
        card.className = 'drama-card';
        card.onclick = () => openDetail(item.id, item.platform);

        card.innerHTML = `
            <img loading="lazy" src="${item.cover || 'assets/placeholder.jpg'}" alt="${item.title}" onerror="this.src='./assets/placeholder.jpg'">
            <div class="badges">
                <span class="badge">${item.platform.toUpperCase()}</span>
            </div>
            <div class="details">
                <h3>${item.title}</h3>
                <p>Drama Pendek</p>
            </div>
        `;
        return card;
    }

    // Default load Home
    loadHome();

    // --- SEARCH VIEW ---
    const searchInput = document.getElementById('search-input');
    const searchChips = document.getElementById('search-platforms');
    const searchResults = document.getElementById('search-results');
    const searchEmpty = document.getElementById('search-empty');
    let currentSearchPlat = 'dramabox'; // default
    let searchTimeout = null;

    // Render chips
    window.PLATFORMS.forEach((plat, i) => {
        const chip = document.createElement('div');
        chip.className = `chip ${i === 0 ? 'active' : ''}`;
        chip.setAttribute('data-plat', plat.id);
        chip.innerText = plat.name;
        chip.onclick = () => {
            document.querySelectorAll('#search-platforms .chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentSearchPlat = plat.id;
            if (searchInput.value.trim().length > 2) triggerSearch();
        };
        searchChips.appendChild(chip);
    });

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query.length < 2) {
            searchResults.classList.add('hidden');
            searchEmpty.classList.remove('hidden');
            return;
        }

        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(triggerSearch, 600);
    });

    async function triggerSearch() {
        const query = searchInput.value.trim();
        searchResults.classList.add('hidden');
        searchEmpty.classList.remove('hidden');
        searchEmpty.innerHTML = '<div class="spinner"></div><p style="margin-top:10px">Mencari...</p>';

        const items = await window.ApiService.search(currentSearchPlat, query);

        if (!items || items.length === 0) {
            searchEmpty.innerHTML = '<span class="material-icons-round">search_off</span><p>Tidak ada hasil untuk "' + query + '"</p>';
            return;
        }

        searchEmpty.classList.add('hidden');
        searchResults.classList.remove('hidden');
        searchResults.className = 'search-results-grid';
        searchResults.innerHTML = '';
        items.forEach(item => {
            searchResults.appendChild(createDramaCard(item));
        });
    }

    // --- SAVED / HISTORY VIEW ---
    const savedTabs = document.querySelectorAll('#view-saved .tab-btn');
    savedTabs.forEach(tab => {
        tab.onclick = () => {
            savedTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.getAttribute('data-target');
            document.getElementById('history-list').classList.add('hidden');
            document.getElementById('favorites-list').classList.add('hidden');
            document.getElementById(target).classList.remove('hidden');
        };
    });

    function loadSaved() {
        const histContainer = document.getElementById('history-list');
        const favContainer = document.getElementById('favorites-list');

        const history = window.StorageManager.getHistory();
        const favorites = window.StorageManager.getFavorites();

        function renderList(container, items, emptyText) {
            container.innerHTML = '';
            if (items.length === 0) {
                container.innerHTML = `<div style="padding:40px 20px; text-align:center; color:#666">${emptyText}</div>`;
                return;
            }
            items.forEach(item => {
                const el = document.createElement('div');
                el.className = 'list-item';
                el.onclick = () => openDetail(item.id, item.platform);

                // time formatting
                let dateStr = '';
                if (item.timestamp) {
                    const d = new Date(item.timestamp);
                    dateStr = d.toLocaleDateString();
                }

                el.innerHTML = `
                    <img src="${item.cover || 'assets/placeholder.jpg'}" class="list-img" onerror="this.src='./assets/placeholder.jpg'">
                    <div class="list-info">
                        <h3>${item.title}</h3>
                        <p>${item.platform.toUpperCase()} &bull; ${dateStr}</p>
                        ${item.episodeNum ? `<div class="list-progress">Eps ${item.episodeNum} &bull; Ditonton</div>` : ''}
                    </div>
                `;
                container.appendChild(el);
            });
        }

        renderList(histContainer, history, "Belum ada riwayat tontonan.");
        renderList(favContainer, favorites, "Belum ada drama yang disimpan.");
    }


    // --- DETAIL OVERLAY ---
    const detailOverlay = document.getElementById('detail-overlay');
    const btnCloseDetail = document.getElementById('btn-close-detail');
    const btnFavorite = document.getElementById('btn-favorite');

    let currentDetail = null;

    btnCloseDetail.onclick = () => {
        detailOverlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    btnFavorite.onclick = () => {
        if (!currentDetail) return;
        const isAdded = window.StorageManager.toggleFavorite({
            id: currentDetail.id,
            title: currentDetail.title,
            cover: currentDetail.cover,
            platform: currentDetail.platform
        });

        if (isAdded) {
            btnFavorite.innerHTML = '<span class="material-icons-round" style="color:var(--accent-primary)">favorite</span>';
        } else {
            btnFavorite.innerHTML = '<span class="material-icons-round">favorite_border</span>';
        }
    };

    // Make openDetail global
    window.openDetail = async function (id, platform) {
        document.body.style.overflow = 'hidden'; // prevent bg body scroll
        detailOverlay.classList.add('active');
        const content = document.getElementById('detail-content');

        // Loader State
        content.innerHTML = `
            <div style="display:flex; justify-content:center; align-items:center; height:50vh;">
                <div class="spinner"></div>
            </div>
        `;

        // Reset favorite button
        btnFavorite.innerHTML = window.StorageManager.isFavorite(id, platform)
            ? '<span class="material-icons-round" style="color:var(--accent-primary)">favorite</span>'
            : '<span class="material-icons-round">favorite_border</span>';

        try {
            // Fetch Detail
            let detailData = null;
            let title = 'Drama Detail', cover = '', desc = 'Deskripsi drama ini tidak tersedia.', episodeCount = 'Banyak';

            // Simplified Detail parsing based on typical API structure
            let rawData;

            // Netshort doesn't have /detail, its /allepisode contains full detail info
            if (platform === 'netshort') {
                rawData = await window.ApiService.getAllEpisodes(platform, id);
            } else {
                rawData = await window.ApiService.getDetail(platform, id);
            }

            let dt = null;
            // Extract best guess logic
            if (rawData) {
                // If nested
                dt = rawData.data || rawData.result || rawData.detail || rawData;
                if (dt && dt.book) dt = dt.book;
                if (dt && dt.drama) dt = dt.drama;
                if (dt && dt.video_data) dt = dt.video_data;
                if (dt && dt.info) dt = dt.info;

                title = dt.title || dt.name || dt.dramaName || dt.shortPlayName || dt.book_name || dt.series_title || title;
                cover = dt.coverUrl || dt.poster || dt.cover || dt.imgUrl || dt.shortPlayCover || dt.thumb_url || dt.series_cover || cover;
                if (window.ApiService && window.ApiService.proxyHeic) cover = window.ApiService.proxyHeic(cover);
                desc = dt.description || dt.desc || dt.intro || dt.abstract || dt.shotIntroduce || dt.series_intro || desc;
                episodeCount = dt.totalEpisodes || dt.episodeCount || dt.totalEpisode || dt.total_chapter || dt.episode_cnt || dt.episode_count || episodeCount;
            }

            // Save to current detail context for Favorite toggle
            currentDetail = { id, title, cover, platform };

            // Start rendering Detail structure
            content.innerHTML = `
                <div class="detail-hero">
                    <img src="${cover || 'assets/placeholder.jpg'}" onerror="this.src='./assets/placeholder.jpg'">
                </div>
                <div class="detail-info">
                    <h1 class="detail-title">${title}</h1>
                    <div class="detail-meta">
                        <span>${platform.toUpperCase()}</span>
                        <span>&bull;</span>
                        <span>${episodeCount} Episodes</span>
                    </div>
                    <button class="btn-primary btn-play-large" id="btn-play-first">
                        <span class="material-icons-round">play_circle</span>
                        Mulai Menonton
                    </button>
                    <div class="detail-desc" id="detail-desc">${desc}</div>
                    
                    <div class="episodes-section">
                        <h3>Semua Episode</h3>
                        <div class="episodes-grid" id="detail-episodes">
                            <div class="spinner" style="grid-column: 1 / -1; margin: 20px auto;"></div>
                        </div>
                    </div>
                </div>
            `;

            // Expand description logic
            document.getElementById('detail-desc').onclick = function () {
                this.classList.toggle('expanded');
            };

            // Fetch & Render Episodes!
            let eps = [];

            if (platform === 'flickreels') {
                eps = (rawData && rawData.data && rawData.data.episodes) || [];
            } else if (platform === 'freereels') {
                eps = (dt && dt.episode_list) || [];
            } else if (platform === 'melolo') {
                eps = (((rawData || {}).data || {}).video_data || {}).video_list || [];
            } else {
                let epsData = await window.ApiService.getAllEpisodes(platform, id);
                if (epsData) {
                    // Try to find the array recursively or by common keys
                    let candidates = [
                        epsData,
                        epsData.data,
                        epsData.result,
                        epsData.list,
                        epsData.items,
                        epsData.records,
                        epsData.chapters,
                        epsData.shortPlayEpisodeInfos,
                        (epsData.data || {}).episodeList,
                        (epsData.data || {}).list,
                        (epsData.data || {}).chapters,
                        ((epsData.data || {}).video_data || {}).video_list
                    ];

                    for (let c of candidates) {
                        if (Array.isArray(c) && c.length > 0) {
                            eps = c;
                            break;
                        }
                    }
                }
            }

            const epContainer = document.getElementById('detail-episodes');
            epContainer.innerHTML = '';

            // Handle no episodes fallback
            if (!Array.isArray(eps) || eps.length === 0) {
                // Generate dummy buttons based on totalEpisodes if real data is missing
                let count = parseInt(episodeCount) || 10;
                if (count > 100) count = 100; // max out
                eps = []; // Ensure it's empty array before pushing
                for (let i = 1; i <= count; i++) {
                    eps.push({ number: i, id: i, label: i });
                }
            }

            eps.forEach((ep, index) => {
                let epNum = ep.number || ep.episode || ep.episodeNumber || ep.index || (index + 1);
                let btn = document.createElement('div');
                btn.className = 'ep-btn';
                btn.innerText = epNum;
                // You can add lock logic here based on VIP properties

                btn.onclick = () => {
                    // Open Player and start playing!
                    if (window.PlayerManager) {
                        window.PlayerManager.openPlayer({
                            showId: id,
                            platform: platform,
                            episodeList: eps,
                            startIndex: index,
                            showInfo: currentDetail
                        });
                    }
                };
                epContainer.appendChild(btn);
            });

            // Bind large Play button to first episode
            document.getElementById('btn-play-first').onclick = () => {
                const firstEp = epContainer.firstElementChild;
                if (firstEp) firstEp.click();
            };

        } catch (e) {
            console.error(e);
            content.innerHTML = `<div style="padding:40px;text-align:center;color:#ff4d4d">Gagal memuat detail drama.</div>`;
        }
    };
});
