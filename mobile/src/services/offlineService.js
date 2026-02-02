import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const OFFLINE_QUEUE_KEY = 'offline_queue';
const OFFLINE_CACHE_KEY = 'offline_cache';

export const OfflineService = {
  // Check if device is online
  isOnline: async () => {
    const state = await NetInfo.fetch();
    return state.isConnected && state.isInternetReachable;
  },

  // Add listener for network state changes
  addNetworkListener: (callback) => {
    return NetInfo.addEventListener(state => {
      callback(state.isConnected && state.isInternetReachable);
    });
  },

  // Queue an action for later execution when offline
  queueAction: async (action) => {
    try {
      const queue = await OfflineService.getQueue();
      queue.push({
        ...action,
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
      });
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error queuing action:', error);
    }
  },

  // Get queued actions
  getQueue: async () => {
    try {
      const stored = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting queue:', error);
      return [];
    }
  },

  // Clear queued actions
  clearQueue: async () => {
    try {
      await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
    } catch (error) {
      console.error('Error clearing queue:', error);
    }
  },

  // Process queued actions when back online
  processQueue: async (apiHandlers) => {
    const queue = await OfflineService.getQueue();
    const results = [];

    for (const action of queue) {
      try {
        const handler = apiHandlers[action.type];
        if (handler) {
          await handler(action.data);
          results.push({id: action.id, success: true});
        }
      } catch (error) {
        results.push({id: action.id, success: false, error: error.message});
      }
    }

    // Remove successful actions from queue
    const failedIds = results.filter(r => !r.success).map(r => r.id);
    const remainingQueue = queue.filter(a => failedIds.includes(a.id));
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remainingQueue));

    return results;
  },

  // Cache data for offline access
  cacheData: async (key, data) => {
    try {
      const cache = await OfflineService.getCache();
      cache[key] = {
        data,
        timestamp: new Date().toISOString(),
      };
      await AsyncStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
      console.error('Error caching data:', error);
    }
  },

  // Get cached data
  getCachedData: async (key) => {
    try {
      const cache = await OfflineService.getCache();
      return cache[key]?.data || null;
    } catch (error) {
      console.error('Error getting cached data:', error);
      return null;
    }
  },

  // Get all cache
  getCache: async () => {
    try {
      const stored = await AsyncStorage.getItem(OFFLINE_CACHE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Error getting cache:', error);
      return {};
    }
  },

  // Clear cache
  clearCache: async () => {
    try {
      await AsyncStorage.removeItem(OFFLINE_CACHE_KEY);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  },

  // Check if cached data is stale (older than maxAge in minutes)
  isCacheStale: async (key, maxAgeMinutes = 30) => {
    try {
      const cache = await OfflineService.getCache();
      const cached = cache[key];
      if (!cached) return true;

      const cacheTime = new Date(cached.timestamp);
      const now = new Date();
      const diffMinutes = (now - cacheTime) / 60000;

      return diffMinutes > maxAgeMinutes;
    } catch (error) {
      return true;
    }
  },
};

export default OfflineService;
