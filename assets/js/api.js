/**
 * api.js - Centralized API calls and data normalization
 */

const API_BASE = 'https://api.sansekai.my.id/api';

const PLATFORMS = [
    { id: 'dramabox', name: 'Dramabox', icon: 'movie' },
    { id: 'reelshort', name: 'Reelshort', icon: 'smart_display' },
    { id: 'shortmax', name: 'Shortmax', icon: 'play_circle' },
    { id: 'netshort', name: 'Netshort', icon: 'theaters' },
    { id: 'melolo', name: 'Melolo', icon: 'ondemand_video' },
    { id: 'flickreels', name: 'Flickreels', icon: 'video_library' },
    { id: 'freereels', name: 'Freereels', icon: 'video_file' }
];

// Helper to fetch JSON from API
async function fetchApi(path) {
    try {
        const response = await fetch(`${API_BASE}${path}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text();
        return JSON.parse(text);
    } catch (e) {
        console.error(`API Error on ${path}:`, e);
        return null; // Return null on error so caller can handle
    }
}

// Normalizer class to ensure the UI gets consistent data structure
// { id, title, cover, platform }

function proxyHeic(url) {
    if (!url) return '';
    if (url.includes('.heic') || url.includes('.HEIC')) {
        return `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=webp`;
    }
    return url;
}

const Normalizer = {
    // --- Dramabox ---
    dramabox: (item) => ({
        id: item.bookId || item.id || item.dramaId,
        title: item.bookName || item.title || item.name || 'Unknown',
        cover: item.coverWap || item.cover || item.poster || item.img || '',
        platform: 'dramabox'
    }),

    // --- Reelshort ---
    reelshort: (item) => ({
        id: item.book_id || item.id || item.series_id,
        title: item.book_title || item.title || item.name || 'Unknown',
        cover: item.book_pic || item.cover || item.poster_url || item.thumbnail || '',
        platform: 'reelshort'
    }),

    // --- Shortmax ---
    shortmax: (item) => ({
        id: item.shortPlayCode || item.shortPlayId || item.id,
        title: item.name || item.title || 'Unknown',
        cover: item.cover || item.coverUrl || item.poster || '',
        platform: 'shortmax'
    }),

    // --- Netshort ---
    netshort: (item) => ({
        id: item.shortPlayId || item.id,
        title: item.shortPlayName || item.name || item.title || 'Unknown',
        cover: item.shortPlayCover || item.coverUrl || item.cover || item.poster || '',
        platform: 'netshort'
    }),

    // --- Melolo ---
    melolo: (item) => ({
        id: item.book_id || item.bookId || item.id,
        title: item.book_name || item.bookName || item.title || item.name || 'Unknown',
        cover: proxyHeic(item.thumb_url || item.cover || item.poster || item.imgUrl || ''),
        platform: 'melolo'
    }),

    // --- Flickreels ---
    flickreels: (item) => ({
        id: item.playlet_id || item.id,
        title: item.title || item.name || 'Unknown',
        cover: item.cover || item.poster || item.image || '',
        platform: 'flickreels'
    }),

    // --- Freereels ---
    freereels: (item) => ({
        id: item.key || item.playlet_id || item.id,
        title: item.title || item.name || 'Unknown',
        cover: item.cover || item.poster || item.image || '',
        platform: 'freereels'
    })
};

// Generic list normalizer that looks at the object and tries to find an array
function normalizeList(data, platformId) {
    if (!data) return [];

    // Data might be directly an array
    let items = Array.isArray(data) ? data : [];

    // Or nested in .data, .list, .result, .items
    if (!Array.isArray(data)) {
        if (data.data && Array.isArray(data.data)) items = data.data;
        else if (data.list && Array.isArray(data.list)) items = data.list;
        else if (data.lists && Array.isArray(data.lists)) items = data.lists;
        else if (data.result && Array.isArray(data.result)) items = data.result;
        else if (data.results && Array.isArray(data.results)) items = data.results;
        else if (data.items && Array.isArray(data.items)) items = data.items;
        else if (data.contentInfos && Array.isArray(data.contentInfos)) items = data.contentInfos;
        else if (data.data && data.data.list && Array.isArray(data.data.list)) items = data.data.list;
        else if (data.data && data.data.lists && Array.isArray(data.data.lists)) items = data.data.lists;
        else if (data.data && data.data.results && Array.isArray(data.data.results)) items = data.data.results;
        else if (data.data && data.data.items && Array.isArray(data.data.items)) items = data.data.items;

        // Melolo nested structure
        if (items.length === 0 && data.data && data.data.cell && Array.isArray(data.data.cell.cell_data)) {
            data.data.cell.cell_data.forEach(cell => {
                if (cell.books && Array.isArray(cell.books)) {
                    items = items.concat(cell.books);
                }
            });
        }
    }

    // fallback: if we still don't find an array, try to find any array property at the top level
    if (items.length === 0 && !Array.isArray(data)) {
        for (const key in data) {
            if (Array.isArray(data[key])) {
                items = data[key];
                break;
            }
        }
    }

    return items.map(item => ({ ...item, ...Normalizer[platformId](item) })).filter(item => item.id);
}

const ApiService = {
    proxyHeic,
    // ----------------------------------------------------------------
    // For You / Home fetching
    // ----------------------------------------------------------------
    getForYou: async (platformId) => {
        const data = await fetchApi(`/${platformId}/foryou`);
        return normalizeList(data, platformId);
    },

    getLatest: async (platformId) => {
        // Only some have /latest, fallback to /foryou or empty
        const map = ['dramabox', 'shortmax', 'netshort', 'flickreels'];
        if (map.includes(platformId)) {
            const data = await fetchApi(`/${platformId}/latest`);
            return normalizeList(data, platformId);
        }
        return [];
    },

    // ----------------------------------------------------------------
    // Detail fetching
    // ----------------------------------------------------------------
    getDetail: async (platformId, id) => {
        // Query param logic
        let queryStr = `?id=${id}`;
        if (platformId === 'shortmax' || platformId === 'netshort') {
            queryStr = `?shortPlayId=${id}`;
        } else if (platformId === 'melolo' || platformId === 'reelshort') {
            queryStr = `?bookId=${id}`;
        }

        let path = `/${platformId}/detail${queryStr}`;
        if (platformId === 'flickreels') {
            path = `/${platformId}/detailAndAllEpisode?id=${id}`;
        } else if (platformId === 'freereels') {
            path = `/${platformId}/detailAndAllEpisode?key=${id}`;
        }

        const data = await fetchApi(path);
        return data; // returns raw data, needs parsing in UI based on platform
    },

    // ----------------------------------------------------------------
    // Episodes fetching (If not combined with detail)
    // ----------------------------------------------------------------
    getAllEpisodes: async (platformId, id) => {
        let path = '';
        if (platformId === 'dramabox') path = `/dramabox/allepisode?bookId=${id}`;
        else if (platformId === 'netshort') path = `/netshort/allepisode?shortPlayId=${id}`;
        else if (platformId === 'reelshort') {
            // we will need to fetch detail first then loop later in UI? Let's just return empty array and handle in UI
            // actually reelshort needs episode by episode streaming.
            return [];
        }
        else if (platformId === 'shortmax') {
            // Similar to reelshort
            return [];
        }

        if (!path) return null;

        const data = await fetchApi(path);
        // Returns raw data containing episode list
        return data;
    },

    // Fetch single episode stream URL
    getEpisodeStream: async (platformId, showId, episodeNumber) => {
        let path = '';
        if (platformId === 'reelshort') {
            path = `/reelshort/episode?bookId=${showId}&episodeNumber=${episodeNumber}`;
        } else if (platformId === 'shortmax') {
            path = `/shortmax/episode?shortPlayId=${showId}&episodeNumber=${episodeNumber}`;
        } else if (platformId === 'melolo') {
            path = `/melolo/stream?videoId=${episodeNumber}`; // Melolo uses videoId directly
        }

        if (path) {
            return await fetchApi(path);
        }
        return null;
    },

    // ----------------------------------------------------------------
    // Search fetching
    // ----------------------------------------------------------------
    search: async (platformId, query) => {
        let qParam = 'query';
        if (platformId === 'reelshort') qParam = 'keyword';
        else if (platformId === 'melolo' || platformId === 'flickreels') qParam = 'q';

        const data = await fetchApi(`/${platformId}/search?${qParam}=${encodeURIComponent(query)}`);
        return normalizeList(data, platformId);
    }
};

window.ApiService = ApiService;
window.PLATFORMS = PLATFORMS;
