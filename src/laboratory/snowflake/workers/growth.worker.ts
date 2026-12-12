import { ReiterGrowth } from "../engine/growth";
import type { Request, Response } from "./protocol";
const scope = self as unknown as {
  onmessage: ((e: MessageEvent<Request>) => void) | null;
  postMessage: (message: Response, transfer?: Transferable[]) => void;
};
let model: ReiterGrowth | undefined;
scope.onmessage = ({ data }) => {
  try {
    const start = performance.now();
    if (data.type === "init") model = new ReiterGrowth(data.config);
    else {
      if (!model) throw Error("Growth is not initialized.");
      if (!Number.isInteger(data.steps) || data.steps < 1 || data.steps > 60)
        throw Error("Batch must be 1–60 steps.");
      for (let i = 0; i < data.steps; i++) {
        if (!model.step()) break;
        if (performance.now() - start >= 16) break;
      }
    }
    const frame = model!.snapshot(performance.now() - start);
    scope.postMessage({ id: data.id, type: "frame", frame }, [
      frame.mass.buffer,
      frame.frozen.buffer,
      frame.freezeStep.buffer,
    ]);
  } catch (error) {
    scope.postMessage({
      id: data.id,
      type: "error",
      message: error instanceof Error ? error.message : "Growth failed.",
    });
  }
};
