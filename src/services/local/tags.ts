import { withDatabase } from '@/services/local/database';
import { compareText, parseStringArray } from '@/services/local/rows';

export function listTags(): Promise<string[]> {
  return withDatabase(async (db) => {
    const rows = await db.getAllAsync<{ tags: string }>('SELECT tags FROM flashcards');
    const tags = new Set<string>();
    for (const row of rows) {
      for (const tag of parseStringArray(row.tags)) {
        if (tag.trim().length > 0) {
          tags.add(tag);
        }
      }
    }
    return [...tags].sort(compareText);
  });
}
