import { getDataMode } from '@/services/data-mode';
import { withDatabase } from '@/services/local/database';
import { getActiveLibraryId } from '@/services/local/library-sync';
import { getApiBaseUrl } from '@/services/server-url';

/**
 * Last time a deck was opened for study, kept on this phone.
 * Library JSON files do not include it.
 */
export function recordDeckUse(deckId: string): Promise<void> {
  const scope = usageScope();
  if (scope == null || deckId.length === 0) {
    return Promise.resolve();
  }
  const usedAt = new Date().toISOString();
  return withDatabase(async (db) => {
    await db.runAsync(
      `INSERT INTO deck_usage (scope, deck_id, used_at) VALUES (?, ?, ?)
       ON CONFLICT(scope, deck_id) DO UPDATE SET used_at = excluded.used_at`,
      scope,
      deckId,
      usedAt,
    );
  });
}

export async function loadDeckUsage(): Promise<Map<string, string>> {
  const scope = usageScope();
  if (scope == null) {
    return new Map();
  }
  const rows = await withDatabase((db) =>
    db.getAllAsync<{ deck_id: string; used_at: string }>(
      'SELECT deck_id, used_at FROM deck_usage WHERE scope = ?',
      scope,
    ),
  );
  return new Map(rows.map((row) => [row.deck_id, row.used_at]));
}

function usageScope(): string | null {
  if (getDataMode() === 'remote') {
    const url = getApiBaseUrl();
    return url == null ? null : `remote:${url}`;
  }
  const libraryId = getActiveLibraryId();
  return libraryId == null ? null : `local:${libraryId}`;
}
