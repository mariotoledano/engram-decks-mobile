import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_PORT, API_TIMEOUT_MS, developmentApiBaseUrl } from '@/constants/api';

const STORAGE_KEY = 'engram.server-url';
const HISTORY_KEY = 'engram.server-urls';
const HISTORY_LIMIT = 8;
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

let savedUrl: string | null = null;
let history: string[] = [];

export type ServerUrlResult = { ok: true; url: string } | { ok: false; message: string };

export function getSavedServerUrl(): string | null {
  return savedUrl;
}

/** Address used for the next request: the one saved on this device, or the dev fallback. */
export function getApiBaseUrl(): string | null {
  return savedUrl ?? developmentApiBaseUrl();
}

export function listServerHistory(): string[] {
  return history.slice();
}

export async function hydrateServerUrl(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) {
      savedUrl = null;
    } else {
      const normalized = normalizeServerUrl(stored);
      savedUrl = normalized.ok ? normalized.url : null;
    }
  } catch {
    savedUrl = null;
  }

  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    history = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && normalizeServerUrl(item).ok)
      : [];
  } catch {
    history = [];
  }
  if (savedUrl != null && !history.includes(savedUrl)) {
    history = [savedUrl, ...history].slice(0, HISTORY_LIMIT);
  }
}

export async function saveServerUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, url);
  savedUrl = url;
  await rememberServerUrl(url);
}

export async function rememberServerUrl(url: string): Promise<void> {
  history = [url, ...history.filter((item) => item !== url)].slice(0, HISTORY_LIMIT);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export async function forgetServerUrl(url: string): Promise<void> {
  history = history.filter((item) => item !== url);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function normalizeServerUrl(raw: string): ServerUrlResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: 'Escribe la dirección del ordenador, por ejemplo 192.168.1.20.' };
  }

  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      ok: false,
      message: 'Esa dirección no es válida. Usa la IP del ordenador, por ejemplo 192.168.1.20.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, message: 'La dirección tiene que empezar por http:// o https://.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, message: 'La dirección no puede incluir usuario ni contraseña.' };
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!host) {
    return {
      ok: false,
      message: 'Esa dirección no es válida. Usa la IP del ordenador, por ejemplo 192.168.1.20.',
    };
  }

  if (LOOPBACK_HOSTS.has(host.toLowerCase())) {
    return {
      ok: false,
      message: 'En el teléfono, localhost es el propio teléfono. Usa la IP del ordenador.',
    };
  }

  const path = parsed.pathname === '/' ? '' : parsed.pathname;
  if (path || parsed.search || parsed.hash) {
    return {
      ok: false,
      message: 'Escribe solo el ordenador y el puerto, sin ruta. Por ejemplo 192.168.1.20:8080.',
    };
  }

  const port = parsed.port || String(API_PORT);
  const portNumber = Number(port);
  if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
    return { ok: false, message: 'El puerto no es válido.' };
  }

  const formattedHost = host.includes(':') ? `[${host}]` : host;
  return { ok: true, url: `${parsed.protocol}//${formattedHost}:${port}` };
}

export async function probeServer(baseUrl: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/actuator/health`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`No hubo respuesta de ${baseUrl}.`);
      }
      throw new Error(
        `No se pudo conectar con ${baseUrl}. Comprueba la IP, el puerto 8080 y que el teléfono está en la misma Wi-Fi.`,
      );
    }

    if (!response.ok) {
      throw new Error(`El servidor respondió con un error (${response.status}).`);
    }

    const text = await response.text();
    let status: unknown;
    try {
      status = text ? (JSON.parse(text) as { status?: unknown }).status : undefined;
    } catch {
      status = undefined;
    }
    if (status !== 'UP') {
      throw new Error('El servidor no está listo.');
    }
  } finally {
    clearTimeout(timeout);
  }
}
