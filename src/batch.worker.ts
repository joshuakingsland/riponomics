import { runBatch, hobbyBatch, type Job } from "./stats";
import { catalog, demoBox } from "./boxes";
self.onmessage = ({ data }: MessageEvent<Job>) => {
  const progress = (done: number) => self.postMessage({ done });
  const box = data.sku ? catalog.bySku(data.sku) : demoBox;
  // Only the demo has a complete price table, so real boxes count pulls.
  if (box.demo)
    self.postMessage({ summary: runBatch(data, progress, box.model) });
  else self.postMessage({ hobby: hobbyBatch(data, progress, box.model) });
};
