let generation = 0;

/** Changes when a local transaction or a remote write updates the library. */
export function libraryGeneration(): number {
  return generation;
}

export function bumpLibraryGeneration(): void {
  generation += 1;
}

/** Bumps the generation only after the write resolves. */
export function bumpLibraryAfter<T>(task: Promise<T>): Promise<T> {
  return task.then((result) => {
    bumpLibraryGeneration();
    return result;
  });
}
