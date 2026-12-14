import type { LibrarySnapshot } from '@/services/local/library-format';

export const STARTER_LIBRARY_ID = 'starter';

/** Snapshot of local decks that already existed before libraries were introduced. */
export const DEVICE_LIBRARY_ID = 'device';

const CREATED_AT = '2026-12-11T21:00:00.000Z';

/** First library on a phone that has none yet: two small decks. */
export function starterLibrary(): LibrarySnapshot {
  return {
    libraryName: 'Starter',
    decks: [
      {
        id: '674a1b000000000000000001',
        name: 'Saludos',
        description: 'Unas palabras para probar el estudio local.',
        tags: ['idiomas'],
        coverType: 'COLOR',
        coverValue: '#C4622D',
        flashcardOrder: [
          '674a1b000000000000000011',
          '674a1b000000000000000012',
          '674a1b000000000000000013',
        ],
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
        lastTimeStudiedAt: null,
      },
      {
        id: '674a1b000000000000000002',
        name: 'Repaso',
        description: 'Tres tarjetas sobre cómo está armado un mazo.',
        tags: ['estudio'],
        coverType: 'COLOR',
        coverValue: '#3E6B58',
        flashcardOrder: [
          '674a1b000000000000000021',
          '674a1b000000000000000022',
          '674a1b000000000000000023',
        ],
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
        lastTimeStudiedAt: null,
      },
    ],
    cards: [
      card('674a1b000000000000000011', '674a1b000000000000000001', 'Hello', 'Hola', ['saludos']),
      card('674a1b000000000000000012', '674a1b000000000000000001', 'Good night', 'Buenas noches', ['saludos']),
      card('674a1b000000000000000013', '674a1b000000000000000001', 'Please', 'Por favor', ['saludos']),
      card(
        '674a1b000000000000000021',
        '674a1b000000000000000002',
        '¿Qué es un mazo?',
        'Un grupo de tarjetas que estudias juntas.',
        ['estudio'],
      ),
      card(
        '674a1b000000000000000022',
        '674a1b000000000000000002',
        '¿Qué es el anverso?',
        'La pista. El reverso es la respuesta.',
        ['estudio'],
      ),
      card(
        '674a1b000000000000000023',
        '674a1b000000000000000002',
        '¿Dónde quedan los cambios?',
        'En el archivo JSON de la biblioteca activa.',
        ['estudio'],
      ),
    ],
  };
}

function card(id: string, deckId: string, front: string, back: string, tags: string[]) {
  return {
    id,
    deckIds: [deckId],
    front,
    back,
    tags,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  };
}
