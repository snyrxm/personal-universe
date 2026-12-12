import test from "node:test";
import assert from "node:assert/strict";
import { nodes, edges } from "../../src/core/data";
import { atlasLayout, atlasPath, buildAtlasLayout } from "../../src/engines/atlasLayout";

test("every canonical topic receives one finite stable 3D position", () => {
  assert.equal(nodes.length, 260);
  assert.equal(atlasLayout.size, nodes.length);
  for (const point of atlasLayout.values()) {
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z));
  }
  const z = [...atlasLayout.values()].map((point) => point.z);
  assert.ok(Math.max(...z) - Math.min(...z) > 12);
});

test("record order and new children do not move existing nodes", () => {
  const reversed = buildAtlasLayout([...nodes].reverse());
  const extra = buildAtlasLayout([...nodes, { id: "synthetic-test-topic", parent: "computer-science", category: "Computer Science" }]);
  for (const [id, point] of atlasLayout) {
    assert.deepEqual(reversed.get(id), point);
    assert.deepEqual(extra.get(id), point);
  }
  assert.ok(extra.has("synthetic-test-topic"));
});

test("ancestry remains visible by ID and edges come from canonical relations", () => {
  assert.deepEqual(atlasPath("index-structures"), ["computer-science", "database-management-systems", "index-structures"]);
  assert.ok(edges.some(([a, b]) => new Set([nodes[a].id, nodes[b].id]).has("index-structures")));
  assert.equal(atlasPath(null).length, 0);
});
