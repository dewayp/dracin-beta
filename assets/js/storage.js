/**
 * storage.js - Local Storage Management
 * Handles Watch History and Favorites
 */

const STORAGE_KEY_HISTORY = 'dramarosi_history';
const STORAGE_KEY_FAVORITES = 'dramarosi_favorites'; // 'disimpan'

const StorageManager = {
    getHistory: function() {
        try {
            const data = localStorage.getItem(STORAGE_KEY_HISTORY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("Error reading history", e);
            return [];
        }
    },

    saveHistory: function(item) {
        // item structure: { id, title, cover, platform, episodeId, episodeNum, progress (sec), duration (sec), timestamp }
        let history = this.getHistory();
        
        // Remove if already exists (to move it to top)
        history = history.filter(h => h.id != item.id || h.platform !== item.platform);
        
        // Add timestamp
        item.timestamp = Date.now();
        
        // Add to beginning
        history.unshift(item);
        
        // Keep only top 50
        if(history.length > 50) history.pop();
        
        localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    },

    getFavorites: function() {
        try {
            const data = localStorage.getItem(STORAGE_KEY_FAVORITES);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("Error reading favorites", e);
            return [];
        }
    },

    isFavorite: function(id, platform) {
        const favs = this.getFavorites();
        return favs.some(f => f.id == id && f.platform === platform);
    },

    toggleFavorite: function(item) {
        // item structure: { id, title, cover, platform }
        let favs = this.getFavorites();
        const index = favs.findIndex(f => f.id == item.id && f.platform === item.platform);
        
        let isAdded = false;
        if (index > -1) {
            // Remove
            favs.splice(index, 1);
        } else {
            // Add
            item.timestamp = Date.now();
            favs.unshift(item);
            isAdded = true;
        }
        
        localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favs));
        return isAdded;
    }
};

window.StorageManager = StorageManager;
