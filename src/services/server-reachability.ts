import { getApiBaseUrl, probeServer } from '@/services/server-url';

export type ServerReachability = 'unknown' | 'online' | 'offline';

let reachability: ServerReachability = 'unknown';
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function getServerReachability(): ServerReachability {
  return reachability;
}

export function subscribeServerReachability(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function markServerOnline(): void {
  setReachability('online');
}

export function markServerOffline(): void {
  setReachability('offline');
}

export function refreshServerReachability(): Promise<void> {
  if (inFlight) {
    return inFlight;
  }
  inFlight = checkServer().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function checkServer(): Promise<void> {
  const baseUrl = getApiBaseUrl();
  if (baseUrl == null) {
    markServerOffline();
    return;
  }
  try {
    await probeServer(baseUrl);
    markServerOnline();
  } catch {
    markServerOffline();
  }
}

function setReachability(next: ServerReachability): void {
  if (reachability === next) {
    return;
  }
  reachability = next;
  for (const listener of listeners) {
    listener();
  }
}
