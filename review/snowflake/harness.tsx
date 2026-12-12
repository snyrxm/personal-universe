import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import SnowflakeSimulator from "../../src/laboratory/snowflake";
const root = createRoot(document.getElementById("root")!);
const mount = () =>
  root.render(
    <Suspense fallback={<p>Loading simulator…</p>}>
      <SnowflakeSimulator initialMode="procedural" />
    </Suspense>,
  );
document.getElementById("mount")!.onclick = mount;
document.getElementById("unmount")!.onclick = () => root.render(null);
mount();
