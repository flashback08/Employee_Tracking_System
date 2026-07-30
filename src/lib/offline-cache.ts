type OfflineCacheEntry = {
  id: string;
  type: 'attendance' | 'unidentified';
  payload: Record<string, unknown>;
  timestamp: string;
};

const offlineQueue: OfflineCacheEntry[] = [];

export function enqueueOfflineRecord(entry: OfflineCacheEntry) {
  offlineQueue.push(entry);
  return offlineQueue.length;
}

export function getOfflineQueue() {
  return [...offlineQueue];
}

export function clearOfflineQueue() {
  offlineQueue.length = 0;
}
