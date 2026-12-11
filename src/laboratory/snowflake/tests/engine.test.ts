import fixture from "./reference.json";
import { PythonRandom } from "../engine/random";
import { generate } from "../engine/procedural";
import { MirrorDrawing } from "../engine/mirror";
import { ReiterGrowth } from "../engine/growth";
import { HexGrid, DIRECTIONS, hexDistance } from "../engine/hexgrid";
import {
  rotate,
  reflect,
  symmetry,
  foldPoint,
  polar,
  distance,
  TAU,
  ARM_AXIS,
  boundingRadius,
  segmentDistance,
} from "../engine/geometry";
import {
  defaults,
  definitions,
  validateConfig,
  MAX_SEGMENTS,
  MAX_STROKE_POINTS,
} from "../engine/config";
import { camera, toScreen, toWorld, zoomAt } from "../rendering/camera";
import { parseSpecimen, serializeSpecimen } from "../engine/specimen";
import { svg } from "../export/artwork";
import type { Geometry, Specimen, ProceduralConfig } from "../types";
let passed = 0;
const failures: string[] = [];
function assert(value: unknown, message = "Assertion failed"): asserts value {
  if (!value) throw Error(message);
}
function equal(a: unknown, b: unknown) {
  assert(JSON.stringify(a) === JSON.stringify(b), "Values differ");
}
function near(a: number, b: number, t = 1e-11) {
  assert(Math.abs(a - b) <= t, `${a} != ${b} (tolerance ${t})`);
}
function throws(fn: () => unknown) {
  let thrown = false;
  try {
    fn();
  } catch {
    thrown = true;
  }
  assert(thrown, "Expected rejection");
}
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log("PASS " + name);
  } catch (e) {
    failures.push(name + ": " + String(e));
    console.error("FAIL " + name, e);
  }
}
function equivalent(a: Geometry, b: Geometry) {
  const key = (g: Geometry) =>
    g
      .map((l) => {
        const pts = l.points.map((p) =>
          [Math.round(p.x * 1e8), Math.round(p.y * 1e8)].join(","),
        );
        return [pts.join(" "), pts.reverse().join(" ")].sort()[0];
      })
      .sort()
      .join(";");
  equal(key(a), key(b));
}

for (const f of fixture.rng)
  test(`CPython random stream exact: seed ${f.seed}`, () => {
    const rng = new PythonRandom(f.seed);
    for (const v of f.values) equal(rng.random(), v);
  });
test("rotation/reflection and distance invariants", () => {
  const p = { x: 0.7, y: -1.3 };
  for (const angle of [0, 1, Math.PI / 2, -4]) {
    near(Math.hypot(...Object.values(rotate(p, angle))), Math.hypot(p.x, p.y));
    near(distance(reflect(reflect(p, angle), angle), p), 0);
  }
  near(distance(rotate({ x: 1, y: 0 }, Math.PI / 2), { x: 0, y: 1 }), 0);
  near(segmentDistance({ x: 3, y: 0 }, { x: 0, y: 0 }, { x: 2, y: 0 }), 1);
});
const base: Geometry = [
  {
    points: [
      { x: 0.05, y: 0.2 },
      { x: 0.12, y: 0.5 },
      { x: 0.04, y: 0.8 },
    ],
    width: 0.01,
  },
];
for (const n of [2, 3, 4, 5, 6, 7, 8, 12])
  test(`Cyclic/dihedral invariance N=${n}`, () => {
    for (const mirror of [false, true]) {
      const g = symmetry(base, n, mirror);
      equal(g.length, n * (mirror ? 2 : 1));
      equivalent(
        g,
        g.map((l) => ({
          ...l,
          points: l.points.map((p) => rotate(p, TAU / n)),
        })),
      );
      if (mirror)
        equivalent(
          g,
          g.map((l) => ({ ...l, points: l.points.map((p) => reflect(p)) })),
        );
    }
  });
test("wedge folding maps every orbit into the same representative", () => {
  const p = polar(0.7, ARM_AXIS + 0.2);
  for (const mirror of [true, false])
    for (let k = 0; k < 6; k++) {
      const q = rotate(p, (TAU * k) / 6);
      near(distance(foldPoint(p, 6, mirror), foldPoint(q, 6, mirror)), 0);
      if (mirror)
        near(
          distance(foldPoint(p, 6, true), foldPoint(reflect(q), 6, true)),
          0,
        );
    }
});
test("camera round trip and pointer-anchored zoom", () => {
  const c = { ...camera(800, 600), zoom: 2.5, panX: 0.3, panY: -0.2 },
    p = { x: 0.5, y: -0.7 };
  near(distance(toWorld(toScreen(p, c), c), p), 0);
  const mouse = { x: 600, y: 150 };
  near(distance(toWorld(mouse, c), toWorld(mouse, zoomAt(c, mouse, 3))), 0);
  equal(zoomAt(c, mouse, 1e9).zoom, 24);
});
for (const f of fixture.procedural)
  test(`Python procedural geometry tolerance: ${f.name}`, () => {
    const g = generate(f.config);
    equal(g.geometry.length, f.segments);
    equal(g.truncated, f.truncated);
    equal(g.baseArm.length, f.baseArm.length);
    g.baseArm.forEach((l, i) => {
      near(l.width, f.baseArm[i].width);
      l.points.forEach((p, j) => near(distance(p, f.baseArm[i].points[j]), 0));
    });
  });
test("procedural determinism, different seeds and complete dihedral symmetry", () => {
  const a = generate(defaults.procedural);
  equal(a, generate(defaults.procedural));
  assert(
    JSON.stringify(a) !==
      JSON.stringify(generate({ ...defaults.procedural, seed: 1 })),
  );
  equivalent(
    a.geometry,
    a.geometry.map((l) => ({ ...l, points: l.points.map((p) => reflect(p)) })),
  );
  near(boundingRadius(a.geometry), 1 + defaults.procedural.thickness / 700);
});
test("bounded recursion and central plate outside arm budget", () => {
  const c: ProceduralConfig = {
    ...defaults.procedural,
    depth: 6,
    branch_sites: 8,
    branch_probability: 1,
    branch_length: 0.9,
    length_decay: 0.9,
  };
  const g = generate(c);
  assert(g.truncated);
  assert(g.baseArm.length <= MAX_SEGMENTS + 2);
  equal(
    generate({ ...c, branch_probability: 0, core_radius: 0 }).baseArm.length,
    1,
  );
});
test("mirror source fixture and pointer-following in every sector", () => {
  const m = new MirrorDrawing();
  m.begin({ x: 0.5, y: -0.2 });
  m.extend({ x: 0.6, y: -0.3 });
  m.end();
  m.strokes[0].points.forEach((p, i) =>
    near(distance(p, fixture.mirror[0].points[i]), 0),
  );
  for (let k = 0; k < 6; k++) {
    const d = new MirrorDrawing(),
      p = polar(0.5, ARM_AXIS + (TAU * k) / 6 + 0.05);
    d.begin(p);
    d.end();
    assert(d.geometry().some((l) => distance(l.points[0], p) < 1e-10));
  }
});
test("clamp, snapping, minimum spacing and point budget", () => {
  const m = new MirrorDrawing({ ...defaults.draw, snap: true });
  near(
    Math.atan2(
      m.constrainPoint(polar(0.5, ARM_AXIS + 0.01)).y,
      m.constrainPoint(polar(0.5, ARM_AXIS + 0.01)).x,
    ),
    ARM_AXIS,
  );
  near(
    Math.atan2(
      m.constrainPoint(polar(0.5, ARM_AXIS + 1)).y,
      m.constrainPoint(polar(0.5, ARM_AXIS + 1)).x,
    ),
    ARM_AXIS + Math.PI / 6,
  );
  m.begin({ x: 0, y: 0.1 });
  m.extend({ x: 0, y: 0.100001 });
  equal(m.geometry()[0].points.length, 1);
  for (let i = 1; i < MAX_STROKE_POINTS; i++)
    m.extend({ x: 0, y: 0.1 + i * 0.01 });
  throws(() => m.extend({ x: 0, y: 99 }));
  m.cancel();
  equal(m.geometry().length, 0);
});
test("undo redo erase any symmetric copy clear and redo invalidation", () => {
  const m = new MirrorDrawing();
  m.begin({ x: 0, y: 0.2 });
  m.extend({ x: 0, y: 0.8 });
  m.end();
  equal(m.erase({ x: 0, y: -0.5 }, 0.01), 1);
  assert(m.undo());
  equal(m.strokes.length, 1);
  assert(m.redo());
  equal(m.strokes.length, 0);
  assert(m.undo());
  assert(m.clear());
  assert(m.undo());
  m.begin({ x: 0.1, y: 0.4 });
  m.end();
  assert(!m.canRedo);
  equal(m.strokes.length, 2);
});
test("strict validation rejects unknown, bool, fractional, NaN, unsafe and inconsistent configs", () => {
  for (const [key, value] of [
    ["depth", 7],
    ["depth", 2.5],
    ["symmetry", true],
    ["branch_angle", NaN],
    ["seed", -1],
    ["seed", 2 ** 32],
    ["arm_length", Infinity],
    ["secret", 4],
  ])
    throws(() =>
      validateConfig("procedural", {
        ...defaults.procedural,
        [key as string]: value,
      }),
    );
  throws(() =>
    validateConfig("growth", {
      ...defaults.growth,
      supersaturation: 0.9,
      threshold: 0.8,
    }),
  );
  throws(() =>
    validateConfig("growth", { ...defaults.growth, grid_radius: 5000 }),
  );
  throws(() => validateConfig("draw", { ...defaults.draw, mirror: "yes" }));
});
test("all source presets validate", () => {
  for (const mode of ["draw", "procedural", "growth"] as const)
    for (const p of Object.values(definitions[mode].presets))
      validateConfig(mode, { ...defaults[mode], ...p });
});
test("hex domain, six equidistant neighbours and axial round trips", () => {
  const g = new HexGrid(40);
  equal(g.indices.length, 1 + 3 * 40 * 41);
  for (const [q, r] of DIRECTIONS) {
    equal(hexDistance(q, r), 1);
    const p = g.world(q, r);
    near(Math.hypot(p.x, p.y), 1 / 40);
    equal(g.worldToAxial(p.x, p.y), [q, r]);
  }
  for (const i of g.indices) {
    const [q, r] = g.axial(i),
      p = g.world(q, r);
    equal(g.worldToAxial(p.x, p.y), [q, r]);
  }
});
for (const f of fixture.growth)
  test(`Python growth parity: step ${f.steps}, anisotropy ${f.config.anisotropy}`, () => {
    const g = new ReiterGrowth(f.config);
    g.step(f.steps);
    equal(Array.from(g.frozen), f.frozen);
    equal(Array.from(g.freezeStep), f.freezeStep);
    equal(g.reachedBoundary, f.reachedBoundary);
    for (let i = 0; i < g.mass.length; i++) near(g.mass[i], f.mass[i], 2e-11);
    if (g.reachedBoundary) equal(g.step(10), 0);
  });
test("browser noisy growth determinism and symmetry", () => {
  const c = { ...defaults.growth, grid_radius: 40, noise: 0.3 },
    a = new ReiterGrowth(c),
    b = new ReiterGrowth(c);
  a.step(250);
  b.step(250);
  equal(Array.from(a.mass), Array.from(b.mass));
  for (const i of a.grid.indices) {
    const [q, r] = a.grid.axial(i);
    for (const j of a.grid.orbit(q, r)) {
      equal(a.frozen[i], a.frozen[j]);
      near(a.mass[i], a.mass[j], 1e-10);
    }
  }
  const d = new ReiterGrowth({ ...c, seed: 1 });
  d.step(250);
  assert(
    JSON.stringify(Array.from(a.mass)) !== JSON.stringify(Array.from(d.mass)),
  );
});
test("all growth presets stay finite and retain reservoir", () => {
  for (const p of Object.values(definitions.growth.presets)) {
    const g = new ReiterGrowth({ ...defaults.growth, ...p, grid_radius: 40 });
    g.step(400);
    for (let i = 0; i < g.mass.length; i++) {
      assert(Number.isFinite(g.mass[i]) && g.mass[i] >= 0);
      if (!g.grid.inside[i]) equal(g.mass[i], g.config.supersaturation);
    }
  }
});
test("growth live rate update versus structural reset", () => {
  const g = new ReiterGrowth({ ...defaults.growth, grid_radius: 40 });
  g.step(50);
  assert(!g.updateConfig({ ...g.config, attachment: 0.002 }));
  equal(g.stepCount, 50);
  assert(g.updateConfig({ ...g.config, grid_radius: 60 }));
  equal(g.stepCount, 0);
  equal(g.frozenCount, 1);
});
test("specimen round trip and malformed replay protection", () => {
  const s: Specimen = {
    schemaVersion: 1,
    engine: "snowflake-browser-1",
    mode: "growth",
    seed: 2026,
    parameters: defaults.growth,
    theme: "Ice",
    steps: 100,
  };
  equal(
    serializeSpecimen(parseSpecimen(serializeSpecimen(s))),
    serializeSpecimen(s),
  );
  for (const bad of [
    { ...s, schemaVersion: 2 },
    { ...s, steps: Infinity },
    { ...s, seed: 9 },
    { ...s, theme: "bad" },
    { ...s, parameters: { ...defaults.growth, grid_radius: 9999 } },
  ])
    throws(() => parseSpecimen(JSON.stringify(bad)));
  throws(() => parseSpecimen("x".repeat(20001)));
});
test("SVG is vector, correctly framed and rejects empty/invalid geometry", () => {
  const g = generate(defaults.procedural).geometry,
    s = svg(g, "Ice");
  equal((s.match(/<polyline /g) || []).length, g.length);
  assert(!s.includes("<image"));
  assert(s.includes("scale(1,-1)"));
  assert(
    svg([{ points: [{ x: 0, y: 0 }], width: 0.1 }], "Ice").includes("<circle"),
  );
  throws(() => svg([], "Ice"));
  throws(() => svg([{ points: [{ x: NaN, y: 0 }], width: 0.1 }], "Ice"));
});
console.log(
  `${passed} mathematical/reference tests passed; ${failures.length} failed.`,
);
if (failures.length) throw Error(failures.join("\n"));
