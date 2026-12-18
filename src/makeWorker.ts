export const makeWorker = () =>
  new Worker(new URL("./batch.worker.ts", import.meta.url));
