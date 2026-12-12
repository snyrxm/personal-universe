import type { GrowthConfig, GrowthFrame } from "../types";
import type { Response } from "./protocol";
// One request in flight. Worker identity plus dispose prevent late responses
// from changing state after reset, rapid mode changes or component unmount.
export class GrowthClient {
  private worker: Worker;
  private pending = false;
  private disposed = false;
  private id = 0;
  constructor(
    config: GrowthConfig,
    onFrame: (frame: GrowthFrame) => void,
    onError: (message: string) => void,
  ) {
    this.worker = new Worker(new URL("./growth.worker.ts", import.meta.url), {
      type: "module",
    });
    this.worker.onmessage = ({ data }: MessageEvent<Response>) => {
      if (this.disposed || data.id !== this.id) return;
      this.pending = false;
      if (data.type === "frame") onFrame(data.frame);
      else onError(data.message);
    };
    this.worker.onerror = (e) => {
      if (!this.disposed) {
        this.pending = false;
        onError(e.message || "Worker unavailable.");
      }
    };
    this.pending = true;
    this.worker.postMessage({ id: ++this.id, type: "init", config });
  }
  advance(steps: number) {
    if (this.disposed || this.pending) return false;
    this.pending = true;
    this.worker.postMessage({ id: ++this.id, type: "advance", steps });
    return true;
  }
  dispose() {
    this.disposed = true;
    this.worker.onmessage = null;
    this.worker.onerror = null;
    this.worker.terminate();
  }
}
