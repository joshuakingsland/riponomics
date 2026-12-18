import { runBatch, hobbyBatch, type Job } from "./stats";
import { hobby } from "./model";
self.onmessage = ({ data }: MessageEvent<Job>) => {
  const progress = (done: number) => self.postMessage({ done });
  if (data.sku === hobby.sku)
    self.postMessage({ counts: hobbyBatch(data, progress) });
  else self.postMessage({ summary: runBatch(data, progress) });
};
