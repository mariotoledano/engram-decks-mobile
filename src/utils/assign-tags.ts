import { requestErrorMessage } from '@/utils/request-feedback';
import { tagKey } from '@/utils/flashcards';

export const MAX_TAGS = 20;
export const MAX_DECK_TAGS = 30;

export interface TaggedItem {
  id: string;
  label: string;
  tags?: readonly string[] | null;
}

export interface TagAssignChange {
  adding: string[];
  removing: string[];
}

export interface TagAdditionPlan {
  ready: { id: string; tags: string[] }[];
  overLimit: string[];
}

export function mergeTags(current: readonly string[], adding: readonly string[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];
  const push = (tag: string) => {
    const trimmed = tag.trim();
    const key = tagKey(trimmed);
    if (key.length === 0 || seen.has(key)) {
      return;
    }
    seen.add(key);
    next.push(trimmed);
  };

  for (const tag of current) {
    push(tag);
  }
  for (const tag of adding) {
    push(tag);
  }
  return next;
}

export function tagLimitMessage(kind: 'mazo' | 'tarjeta', labels: readonly string[]): string {
  if (labels.length === 0) {
    return '';
  }
  const maxTags = kind === 'mazo' ? MAX_DECK_TAGS : MAX_TAGS;
  if (labels.length === 1) {
    const article = kind === 'mazo' ? 'el mazo' : 'la tarjeta';
    return `No se han añadido etiquetas a ${article} «${labels[0]}» porque superaría el máximo de ${maxTags}.`;
  }
  const noun = kind === 'mazo' ? 'mazos' : 'tarjetas';
  return `No se han añadido etiquetas a ${labels.length} ${noun} porque superarían el máximo de ${maxTags}.`;
}

export function applyTagEdit(
  current: readonly string[],
  adding: readonly string[],
  removing: readonly string[],
): string[] {
  const drop = new Set(removing.map(tagKey).filter((key) => key.length > 0));
  return mergeTags(current, adding).filter((tag) => !drop.has(tagKey(tag)));
}

function sameTags(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((tag, index) => tagKey(tag) === tagKey(right[index] ?? ''));
}

export function planTagUpdates(
  items: readonly TaggedItem[],
  adding: readonly string[],
  removing: readonly string[],
  maxTags: number = MAX_TAGS,
): TagAdditionPlan {
  const ready: { id: string; tags: string[] }[] = [];
  const overLimit: string[] = [];

  for (const item of items) {
    const current = mergeTags(item.tags ?? [], []);
    const next = applyTagEdit(current, adding, removing);
    if (sameTags(next, current)) {
      continue;
    }
    if (next.length > maxTags) {
      overLimit.push(item.label);
      continue;
    }
    ready.push({ id: item.id, tags: next });
  }

  return { ready, overLimit };
}

export async function saveTagUpdates<T>(
  items: readonly TaggedItem[],
  adding: readonly string[],
  removing: readonly string[],
  save: (id: string, tags: string[]) => Promise<T>,
  maxTags: number = MAX_TAGS,
): Promise<{ updated: T[]; overLimit: string[]; error: string | null }> {
  const plan = planTagUpdates(items, adding, removing, maxTags);
  if (plan.ready.length === 0) {
    return { updated: [], overLimit: plan.overLimit, error: null };
  }

  const results = await Promise.allSettled(plan.ready.map((item) => save(item.id, item.tags)));
  const updated: T[] = [];
  let error: string | null = null;
  for (const result of results) {
    if (result.status === 'fulfilled') {
      updated.push(result.value);
    } else if (error === null) {
      error = requestErrorMessage(result.reason);
    }
  }

  return { updated, overLimit: plan.overLimit, error };
}
