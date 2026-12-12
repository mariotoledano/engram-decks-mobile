import { getDataMode } from '@/services/data-mode';
import * as localMaintenance from '@/services/local/maintenance';
import * as remoteMaintenance from '@/services/remote/maintenance';
import type { Flashcard, MaintenanceSummary } from '@/types/api';

function maintenance() {
  return getDataMode() === 'local' ? localMaintenance : remoteMaintenance;
}

export function getMaintenanceSummary(): Promise<MaintenanceSummary> {
  return maintenance().getMaintenanceSummary();
}

export function listMaintenanceFlashcards(query: string, tag: string, deckId?: string): Promise<Flashcard[]> {
  return maintenance().listMaintenanceFlashcards(query, tag, deckId);
}

export function deleteAllDecks(): Promise<void> {
  return maintenance().deleteAllDecks();
}

export function deleteAllFlashcards(): Promise<void> {
  return maintenance().deleteAllFlashcards();
}

export function deleteUnlinkedFlashcards(): Promise<void> {
  return maintenance().deleteUnlinkedFlashcards();
}
