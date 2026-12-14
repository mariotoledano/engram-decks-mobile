import { API_TIMEOUT_MS } from '@/constants/api';
import { shareLibraryText } from '@/services/local/library-files';
import { libraryIdFromName, parseLibrary } from '@/services/local/library-format';
import { normalizeServerUrl } from '@/services/server-url';

/** Fetches the server library file and hands it to the user. It does not become a local library. */
export async function downloadServerLibrary(rawUrl: string): Promise<string> {
  const normalized = normalizeServerUrl(rawUrl);
  if (!normalized.ok) {
    throw new Error(normalized.message);
  }

  const baseUrl = normalized.url;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1/library`, {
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
  } finally {
    clearTimeout(timeout);
  }

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`El servidor respondió con un error (${response.status}).`);
  }

  const snapshot = parseLibrary(text);
  const filename = filenameFromDisposition(response.headers.get('Content-Disposition')) ?? fallbackFilename(snapshot.libraryName);
  await shareLibraryText(filename, text);
  return filename;
}

function filenameFromDisposition(header: string | null): string | null {
  if (header == null) {
    return null;
  }
  const encoded = /filename\*=(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (encoded?.[1] != null) {
    try {
      return safeFilename(decodeURIComponent(encoded[1].trim()));
    } catch {
      return null;
    }
  }
  const plain = /filename="([^"]+)"/.exec(header) ?? /filename=([^;]+)/.exec(header);
  return safeFilename(plain?.[1]?.trim().replace(/^"|"$/g, '') ?? '');
}

function safeFilename(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return null;
  }
  return trimmed.toLowerCase().endsWith('.json') ? trimmed : `${trimmed}.json`;
}

function fallbackFilename(libraryName: string): string {
  const slug = libraryIdFromName(libraryName);
  const safe = slug.length > 0 ? slug : 'biblioteca';
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${safe}_${now.getFullYear()}-${month}-${day}.json`;
}
