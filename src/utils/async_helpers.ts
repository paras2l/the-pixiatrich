// Async helper utilities for PIXI AI System (TypeScript)

export async function gatherLimited<T>(limit: number, coroutines: Array<() => Promise<T>>): Promise<T[]> {
  const semaphore = Math.max(1, limit);
  const results: T[] = [];
  let running = 0;
  let index = 0;

  return new Promise((resolveAll, rejectAll) => {
    function runNext() {
      if (index >= coroutines.length && running === 0) {
        resolveAll(results);
        return;
      }
      while (running < semaphore && index < coroutines.length) {
        const currentIndex = index;
        const fn = coroutines[currentIndex];
        index++;
        running++;
        fn()
          .then((result) => {
            results[currentIndex] = result;
          })
          .catch(rejectAll)
          .finally(() => {
            running--;
            runNext();
          });
      }
    }
    runNext();
  });
}

