import { getDataMode } from '@/services/data-mode';
import * as localTags from '@/services/local/tags';
import * as remoteTags from '@/services/remote/tags';

function tags() {
  return getDataMode() === 'local' ? localTags : remoteTags;
}

export function listTags(): Promise<string[]> {
  return tags().listTags();
}
