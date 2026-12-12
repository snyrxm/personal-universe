import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { categories, children, edges, nodes } from "../core/data";
import { signal, statusOf, topicSignal } from "../core/activity";
import { DOMAIN_STYLES, domainStyleFor } from "../core/domains";
import {
  anchors,
  heroCenter,
  heroSample,
  neighborhood,
  random,
  strand,
  TAU,
} from "./anatomy";
import type { Settings } from "./Ascii";

export interface OrganismCameraActions {
  zoomIn: () => void;
  zoomOut: () => void;
  fitMap: () => void;
}

export type SceneProps = {
  home: boolean;
  id: string | null;
  quality: string;
  category: string;
  reducedMotion?: boolean;
  settings: Settings;
  onSelect: (id: string) => void;
  onHover?: (id: string | null) => void;
  onStats: (s: string) => void;
  hidden: boolean;
  controlsRef?: React.MutableRefObject<OrganismCameraActions | null>;
};

const PROJECT_NODE_IDS = new Set([
  "snowflake-generator",
  "projects-and-experimentation",
  "simulations",
  "generative-art",
]);

const vertex = `
attribute vec3 target;
attribute vec3 colorFrom;
attribute vec3 colorTo;
attribute float tone;
attribute float seed;
attribute float flow;
attribute float recordedLight;
attribute float roleFrom;
attribute float roleTo;
uniform float progress, time, home, intensity, ratio, detail;
uniform float parallax;
uniform vec2 cursor;
uniform vec3 origin;
uniform float entering;
varying float vLight, vRole, vDepth;
varying vec3 vColor;
void main() {
  float p = smoothstep(.08, .92, progress);
  float gather = smoothstep(0., .32, progress) * (1. - smoothstep(.32, .85, progress)) * entering;
  vec3 v = mix(position, target, p);
  v = mix(v, origin, gather * .62);
  float role = mix(roleFrom, roleTo, p);
  vColor = mix(colorFrom, colorTo, p);

  float pulse = entering * (1. - progress) * exp(-abs(length(position - origin) - progress * 7.) * 3.);
  v.x += parallax * clamp(cursor.x, -1., 1.) * .04 * v.z;

  float spread = sin(p * 3.14159);
  v += vec3(sin(seed * 73.), cos(seed * 31.), sin(seed * 27.)) * spread * (.09 + seed * .22);

  // Gentle organic breathing wave (quiet on background nodes)
  float wave = time * .42 + v.y * .85 + v.z * .52;
  float swayAmp = mix(.012, .052, home) * intensity * step(.2, role);
  v.x += sin(wave + seed * 6.28) * swayAmp;
  v.y += cos(wave * .79 + seed * 4.1) * swayAmp * .85;

  float glint = flow < 0. ? 0. : pow(max(0., cos(flow * 6.283 - time * 2.1)), 22.) * .48;

  vec4 mv = modelViewMatrix * vec4(v, 1.);
  vec4 clip = projectionMatrix * mv;
  vec2 diff = clip.xy / clip.w - cursor;
  float radius = mix(24., 14., home);
  float touch = exp(-dot(diff, diff) * radius) * intensity;

  // Smooth tangential & outward curl around pointer on Home and Atlas
  vec2 radial = normalize(diff + vec2(1e-4));
  vec2 tang = vec2(-radial.y, radial.x);
  clip.xy += (radial * .052 + tang * sin(wave + length(diff) * 14.) * .022) * touch * clip.w;
  gl_Position = clip;

  vDepth = clamp((20. + mv.z) / 11., .22, 1.);
  vRole = role;
  vLight = clamp(tone * (.48 + .52 * vDepth) + recordedLight + pulse * .35 + glint * (1. - home) + touch * .45, 0., 1.25);

  float baseSize = mix(mix(2.0, 5.2, clamp(role, 0., 1.5) / 1.5), mix(2.4, 5.0, tone), home);
  gl_PointSize = clamp(baseSize * ratio * detail * 12. / max(1.5, -mv.z), 1.2, 16.);
}
`;

const fragment = `
uniform float home, brightness, contrast, invert, particleBrightness, ratio;
uniform vec2 resolution;
uniform vec3 labelMasks[32];
uniform float maskCount;
varying float vLight, vRole, vDepth;
varying vec3 vColor;
void main() {
  float dist = length(gl_PointCoord - .5);
  float dotMask = smoothstep(.5, .08, dist);
  if (dotMask <= .005) discard;

  float v = clamp((vLight - .42) * contrast + .45 + brightness, 0., 1.15);
  v = mix(v, 1. - v, invert);

  float roleAlpha = vRole < .25 ? .22 : (vRole > 1.4 ? .96 : .68);
  float alpha = dotMask * roleAlpha * (.18 + .72 * min(1., v)) * particleBrightness;

  // Subtle dimming right behind HTML labels in spatial graph mode
  if (home < .5) {
    vec2 pixel = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
    for (int i = 0; i < 32; i++) {
      if (float(i) >= maskCount) break;
      vec3 m = labelMasks[i];
      vec2 d = (pixel - m.xy) / vec2(m.z, 22. * max(1., ratio));
      alpha *= 1. - .76 * exp(-dot(d, d) * 2.2);
    }
  }

  vec3 highlight = mix(vColor, vec3(1., 1., 1.), smoothstep(.65, 1.2, v) * .28);
  gl_FragColor = vec4(highlight, clamp(alpha, 0., .96));
}
`;

type CameraPose = { eye: T.Vector3; at: T.Vector3; fov: number };

export function Organism(props: SceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const el = host.current!;
    const mediaReduced = matchMedia("(prefers-reduced-motion: reduce)");

    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      el.textContent = "Interactive 3D view unavailable. Use Search or Browse below to explore topics.";
      return;
    }

    el.appendChild(renderer.domElement);
    const labels = document.createElement("div");
    labels.className = "spatial-labels";
    el.appendChild(labels);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 14);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.07;
    orbit.minDistance = 4.2;
    orbit.maxDistance = 36;
    orbit.enablePan = true;

    const count = 48000;
    const randSeed = random(1729);
    const geo = new T.BufferGeometry();
    const from = new Float32Array(count * 3);
    const to = new Float32Array(count * 3);
    const colorFrom = new Float32Array(count * 3);
    const colorTo = new Float32Array(count * 3);
    const roleFrom = new Float32Array(count);
    const roleTo = new Float32Array(count);
    const tone = new Float32Array(count);
    const seeds = new Float32Array(count);
    const light = new Float32Array(count);
    const flow = new Float32Array(count).fill(-1);

    for (let i = 0; i < count; i++) {
      seeds[i] = randSeed();
      tone[i] = 0.35 + randSeed() * 0.65;
    }

    geo.setAttribute("position", new T.BufferAttribute(from, 3));
    geo.setAttribute("target", new T.BufferAttribute(to, 3));
    geo.setAttribute("colorFrom", new T.BufferAttribute(colorFrom, 3));
    geo.setAttribute("colorTo", new T.BufferAttribute(colorTo, 3));
    geo.setAttribute("roleFrom", new T.BufferAttribute(roleFrom, 1));
    geo.setAttribute("roleTo", new T.BufferAttribute(roleTo, 1));
    geo.setAttribute("tone", new T.BufferAttribute(tone, 1));
    geo.setAttribute("seed", new T.BufferAttribute(seeds, 1));
    geo.setAttribute("recordedLight", new T.BufferAttribute(light, 1));
    geo.setAttribute("flow", new T.BufferAttribute(flow, 1));

    const uni = {
      particleBrightness: { value: 0.85 },
      resolution: { value: new T.Vector2() },
      labelMasks: { value: Array.from({ length: 32 }, () => new T.Vector3()) },
      maskCount: { value: 0 },
      origin: { value: new T.Vector3() },
      parallax: { value: 0 },
      entering: { value: 0 },
      progress: { value: 1 },
      time: { value: 0 },
      home: { value: 1 },
      ratio: { value: 1 },
      intensity: { value: 0.65 },
      detail: { value: 1 },
      cursor: { value: new T.Vector2(-5, -5) },
      brightness: { value: 0 },
      contrast: { value: 1.05 },
      invert: { value: 0 },
    };

    const mat = new T.ShaderMaterial({
      uniforms: uni,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });

    const cloud = new T.Points(geo, mat);
    cloud.frustumCulled = false;
    scene.add(cloud);

    let lines: T.LineSegments<T.BufferGeometry, T.LineBasicMaterial> | undefined;
    let buttons: HTMLButtonElement[] = [];
    let active = new Map<string, T.Vector3>();
    let prior = new Map<string, T.Vector3>();
    let start = 0;
    let key = "";
    let mode = "";
    let lastSeparation = 0;
    let lastCategory = "All";
    let prevHome = 1;
    let lastQuality = "";
    let frame = 0;
    let prevTime = 0;
    let avg = 16.7;
    let tally = 0;
    let dragging = false;
    let userCamera = false;
    let hoveredId: string | null = null;
    let homeFormation = 0;
    let nextFormationAt = performance.now() + 6800;
    let inView = true;
    const visibility = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
    }, { threshold: .01 });
    visibility.observe(el);

    const poses = new Map<string, CameraPose>();
    let begin: CameraPose;
    let end: CameraPose;
    const pose = () => ({
      eye: camera.position.clone(),
      at: orbit.target.clone(),
      fov: camera.fov,
    });

    const pointer = new T.Vector2(-5, -5);
    const pointerPx = { x: -9999, y: -9999 };
    let pointerInside = false;
    let pointerDownPos = { x: 0, y: 0 };
    const pointerDiagnostic = import.meta.env.DEV
      ? (window as Window & { __organismPointerDiagnostic?: (value: object | null) => void }).__organismPointerDiagnostic
      : undefined;

    const onPointerMove = (e: PointerEvent) => {
      if (!latest.current.home) return;
      const r = renderer.domElement.getBoundingClientRect();
      pointerPx.x = e.clientX - r.left;
      pointerPx.y = e.clientY - r.top;
      pointerInside = pointerPx.x >= 0 && pointerPx.y >= 0 && pointerPx.x <= r.width && pointerPx.y <= r.height;
      pointer.set(
        pointerInside ? (pointerPx.x / Math.max(1, r.width)) * 2 - 1 : -5,
        pointerInside ? 1 - (pointerPx.y / Math.max(1, r.height)) * 2 : -5,
      );
    };

    const onPointerLeave = () => {
      pointer.set(-5, -5);
      pointerInside = false;
      pointerPx.x = -9999;
      pointerPx.y = -9999;
      if (hoveredId !== null) {
        hoveredId = null;
        latest.current.onHover?.(null);
      }
    };

    const onCanvasDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onCanvasUp = (e: PointerEvent) => {
      if (latest.current.home) return;
      if (e.target !== renderer.domElement) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6 && hoveredId) {
        latest.current.onSelect(hoveredId);
      }
    };

    const hero = el.closest<HTMLElement>("[data-hero-pointer]");
    const pointerTarget = hero ?? el;
    pointerTarget.addEventListener("pointermove", onPointerMove);
    pointerTarget.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("pointerdown", onCanvasDown);
    renderer.domElement.addEventListener("pointerup", onCanvasUp);

    orbit.addEventListener("start", () => {
      dragging = true;
      userCamera = true;
    });
    orbit.addEventListener("end", () => {
      dragging = false;
    });

    function zoomBy(factor: number) {
      userCamera = true;
      const offset = camera.position.clone().sub(orbit.target);
      const nextDist = T.MathUtils.clamp(
        offset.length() * factor,
        orbit.minDistance,
        orbit.maxDistance,
      );
      offset.normalize().multiplyScalar(nextDist);
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
    }

    if (props.controlsRef) {
      props.controlsRef.current = {
        zoomIn: () => zoomBy(0.78),
        zoomOut: () => zoomBy(1.28),
        fitMap: () => {
          userCamera = false;
          begin = pose();
          start = performance.now();
        },
      };
    }

    function resize() {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const scale = Math.max(1, 0.9 / (w / h)) / Math.max(1, 0.9 / camera.aspect);
      if (begin && end && scale !== 1 && Number.isFinite(scale)) {
        for (const state of new Set([begin, end, ...poses.values()])) {
          state.eye.sub(state.at).multiplyScalar(scale).add(state.at);
        }
        camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target);
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    function layout(now: number, p: SceneProps) {
      const oldKey = key,
        oldFocus = mode;
      mode = p.id ?? "";
      key = p.home ? `home-${homeFormation}` : mode || "global";
      if (oldKey) poses.set(oldKey, pose());
      prior = active;
      active = anchors(p.home ? null : mode || null, p.settings.separation);
      lastSeparation = p.settings.separation;
      lastCategory = p.category;

      const visibleNodes = p.home ? [] : neighborhood(mode || null);
      const seedPoint = prior.get(mode) || new T.Vector3();
      const dest = [...active.values()];
      const destIds = [...active.keys()];
      const evidence = destIds.map((id) => topicSignal(id, Date.now()));
      const destRgb = visibleNodes.map((n) => {
        const d = domainStyleFor(n.category).rgb;
        const dim =
          !p.home && !mode && p.category !== "All" && p.category !== n.category ? 0.28 : 1;
        return [d[0] * dim, d[1] * dim, d[2] * dim] as const;
      });

      uni.origin.value.copy(seedPoint);
      uni.entering.value = mode && prior.has(mode) ? 1 : 0;

      const relPairs: { a: T.Vector3; b: T.Vector3; ca: readonly number[]; cb: readonly number[]; activeEdge: boolean }[] = [];
      if (!p.home) {
        if (!mode) {
          for (let i = 0; i < visibleNodes.length; i++) {
            for (let j = i + 1; j < visibleNodes.length; j++) {
              const a = active.get(visibleNodes[i].id);
              const b = active.get(visibleNodes[j].id);
              if (a && b) {
                relPairs.push({
                  a,
                  b,
                  ca: domainStyleFor(visibleNodes[i].category).rgb,
                  cb: domainStyleFor(visibleNodes[j].category).rgb,
                  activeEdge: p.category === "All" || visibleNodes[i].category === p.category || visibleNodes[j].category === p.category,
                });
              }
            }
          }
        } else {
          for (const [ai, bi] of edges) {
            const na = nodes[ai],
              nb = nodes[bi];
            const pa = active.get(na.id),
              pb = active.get(nb.id);
            if (pa && pb) {
              relPairs.push({
                a: pa,
                b: pb,
                ca: domainStyleFor(na.category).rgb,
                cb: domainStyleFor(nb.category).rgb,
                activeEdge: na.id === mode || nb.id === mode,
              });
            }
          }
        }
      }

      const rand = random(2026);
      const pt = new T.Vector3();
      const mix = T.MathUtils.smoothstep(uni.progress.value, 0.08, 0.92);

      for (let i = 0; i < count; i++) {
        light[i] = 0;
        flow[i] = -1;
        const j = i * 3;
        for (let d = 0; d < 3; d++) {
          from[j + d] += (to[j + d] - from[j + d]) * mix;
          colorFrom[j + d] += (colorTo[j + d] - colorFrom[j + d]) * mix;
        }
        roleFrom[i] += (roleTo[i] - roleFrom[i]) * mix;

        const k = seeds[i];

        if (p.home) {
          // Pure organic 5-cluster swirling particle nebula (no jellyfish bell)
          const gCount = DOMAIN_STYLES.length;
          if (k < 0.74) {
            const g = i % gCount;
            pt.copy(heroSample(homeFormation, g, rand));
            const rgb = DOMAIN_STYLES[g].rgb;
            colorTo[j] = rgb[0];
            colorTo[j + 1] = rgb[1];
            colorTo[j + 2] = rgb[2];
            roleTo[i] = k < 0.25 ? 1.45 : 1.05;
          } else if (k < 0.92) {
            const gA = i % gCount;
            const gB = (gA + 1 + (i % 2)) % gCount;
            const u = rand();
            flow[i] = u;
            pt.copy(strand(heroCenter(homeFormation, gA), heroCenter(homeFormation, gB), u, i % 13, 0.36));
            const ca = DOMAIN_STYLES[gA].rgb;
            const cb = DOMAIN_STYLES[gB].rgb;
            colorTo[j] = ca[0] + (cb[0] - ca[0]) * u;
            colorTo[j + 1] = ca[1] + (cb[1] - ca[1]) * u;
            colorTo[j + 2] = ca[2] + (cb[2] - ca[2]) * u;
            roleTo[i] = 0.85;
          } else {
            // Subtle sparse outer field stardust
            const ang = rand() * TAU;
            const r = 2.8 + rand() * 5.2;
            pt.set(
              1.4 + Math.cos(ang) * r,
              (rand() - 0.5) * 6.5,
              Math.sin(ang) * r * 0.65 - 1.5,
            );
            colorTo[j] = 0.75;
            colorTo[j + 1] = 0.78;
            colorTo[j + 2] = 0.84;
            roleTo[i] = 0.12;
          }
        } else {
          // Spatial Network Mode (Global Domain Constellation or Local Topic Network)
          const slot = i % Math.max(1, dest.length);
          const center = dest[slot] ?? new T.Vector3();
          const rgb = destRgb[slot] ?? [0.95, 0.95, 0.95];
          const nodeId = destIds[slot] ?? "";
          const isFocusNode = mode ? slot === 0 : false;
          const isProject = PROJECT_NODE_IDS.has(nodeId);

          if (k < 0.09) {
            // Faint ambient background space points
            const ang = rand() * TAU;
            const dist = 3 + rand() * 8.5;
            pt.set(Math.cos(ang) * dist, (rand() - 0.5) * 9, -4.5 - rand() * 3.5);
            colorTo[j] = 0.48;
            colorTo[j + 1] = 0.5;
            colorTo[j + 2] = 0.55;
            roleTo[i] = 0.08;
          } else if (k < 0.34 && relPairs.length) {
            // Neural signal stream along actual node edges
            const edge = relPairs[i % relPairs.length];
            const u = rand();
            flow[i] = u;
            pt.copy(strand(edge.a, edge.b, u, i % 9, edge.activeEdge ? 0.04 : 0.09));
            colorTo[j] = edge.ca[0] + (edge.cb[0] - edge.ca[0]) * u;
            colorTo[j + 1] = edge.ca[1] + (edge.cb[1] - edge.ca[1]) * u;
            colorTo[j + 2] = edge.ca[2] + (edge.cb[2] - edge.ca[2]) * u;
            roleTo[i] = edge.activeEdge ? 0.95 : 0.45;
          } else {
            // Clean 3D node sphere cluster + optional orbital halo ring for focus/projects
            const theta = rand() * TAU;
            const phi = Math.acos(2 * rand() - 1);
            const ev = evidence[slot];
            light[i] = ev ? ev.light : 0;

            if ((isFocusNode || isProject) && k > 0.82) {
              // Orbital ring cue for active or project nodes
              const ringR = isFocusNode ? 0.52 : 0.44;
              const ringAngle = rand() * TAU;
              pt.set(
                center.x + Math.cos(ringAngle) * ringR,
                center.y + Math.sin(ringAngle) * ringR * 0.68,
                center.z + Math.sin(ringAngle * 2) * 0.12,
              );
              roleTo[i] = 1.65;
            } else {
              const nodeRad = (isFocusNode ? 0.52 : mode ? 0.3 : 0.68) * Math.pow(rand(), 0.65);
              pt.set(
                center.x + nodeRad * Math.sin(phi) * Math.cos(theta),
                center.y + nodeRad * Math.cos(phi),
                center.z + nodeRad * Math.sin(phi) * Math.sin(theta),
              );
              roleTo[i] = isFocusNode ? 1.8 : 1.2;
            }

            colorTo[j] = rgb[0];
            colorTo[j + 1] = rgb[1];
            colorTo[j + 2] = rgb[2];
          }
        }

        if (!oldKey) {
          pt.toArray(from, j);
          colorFrom[j] = colorTo[j];
          colorFrom[j + 1] = colorTo[j + 1];
          colorFrom[j + 2] = colorTo[j + 2];
          roleFrom[i] = roleTo[i];
        }
        pt.toArray(to, j);
      }

      geo.attributes.recordedLight.needsUpdate = true;
      geo.attributes.flow.needsUpdate = true;
      geo.attributes.position.needsUpdate = true;
      geo.attributes.target.needsUpdate = true;
      geo.attributes.colorFrom.needsUpdate = true;
      geo.attributes.colorTo.needsUpdate = true;
      geo.attributes.roleFrom.needsUpdate = true;
      geo.attributes.roleTo.needsUpdate = true;

      lines?.geometry.dispose();
      lines?.material.dispose();
      if (lines) scene.remove(lines);

      if (!p.home && relPairs.length) {
        const linePositions: number[] = [];
        const lineColors: number[] = [];
        relPairs.forEach((edge, idx) => {
          const segs = 28;
          const dim = edge.activeEdge ? 0.85 : 0.24;
          for (let s = 0; s < segs; s++) {
            const t0 = s / segs,
              t1 = (s + 1) / segs;
            strand(edge.a, edge.b, t0, idx, 0.08).toArray(
              linePositions,
              linePositions.length,
            );
            strand(edge.a, edge.b, t1, idx, 0.08).toArray(
              linePositions,
              linePositions.length,
            );
            lineColors.push(
              edge.ca[0] * dim,
              edge.ca[1] * dim,
              edge.ca[2] * dim,
              edge.cb[0] * dim,
              edge.cb[1] * dim,
              edge.cb[2] * dim,
            );
          }
        });
        const wire = new T.BufferGeometry();
        wire.setAttribute("position", new T.Float32BufferAttribute(linePositions, 3));
        wire.setAttribute("color", new T.Float32BufferAttribute(lineColors, 3));
        lines = new T.LineSegments(
          wire,
          new T.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.42,
          }),
        );
        scene.add(lines);
      } else {
        lines = undefined;
      }

      labels.replaceChildren();
      buttons = [];
      if (!p.home) {
        visibleNodes.forEach((n) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "nodeLabel";
          const dStyle = domainStyleFor(n.category);
          const dot = document.createElement("span");
          dot.className = "domain-marker nodeLabelDot";
          dot.dataset.shape = dStyle.shape;
          dot.style.setProperty("--domain-color", dStyle.color);
          const txt = document.createElement("span");
          txt.textContent = n.title;
          b.append(dot, txt);
          b.title = `${n.title} — ${n.category}`;
          b.dataset.id = n.id;
          b.dataset.recorded = String(signal.has(n.id));
          b.dataset.status = statusOf(n.id);
          b.dataset.project = String(PROJECT_NODE_IDS.has(n.id));
          b.onclick = () => latest.current.onSelect(n.id);
          labels.appendChild(b);
          buttons.push(b);
        });
      }

      begin = pose();
      const narrow = el.clientWidth < 768;
      const baseZ = (p.home ? 11.4 : mode ? 11.8 : 13.4) * Math.max(1, 0.9 / camera.aspect);
      const bounds = dest.length ? new T.Box3().setFromPoints(dest) : new T.Box3();
      const extent = bounds.getSize(new T.Vector3());
      const center = dest.length ? bounds.getCenter(new T.Vector3()) : new T.Vector3();
      const fit = mode
        ? Math.max(extent.y + 2.8, (extent.x + 3.6) / Math.max(0.6, camera.aspect)) /
            2 /
            Math.tan(T.MathUtils.degToRad(22.5)) +
          2.6
        : baseZ;

      end =
        poses.get(key) ?? {
          at: mode
            ? center
            : p.home
              ? new T.Vector3(narrow ? 2.4 : 0.35, narrow ? -1.4 : 0.05, 0)
              : new T.Vector3(0, 0, 0),
          eye: mode
            ? center.clone().add(new T.Vector3(0.35, 0.2, fit))
            : p.home
              ? new T.Vector3(narrow ? 2.4 : 0, narrow ? -0.6 : 0.1, narrow ? baseZ * 1.12 : baseZ)
              : new T.Vector3(0.6, 0.35, baseZ),
          fov: 44,
        };

      if (mode && oldKey && prior.has(mode) && !poses.has(key)) {
        begin.at.lerp(seedPoint, 0.08);
      }
      prevHome = uni.home.value;
      const isReduced = mediaReduced.matches || !!p.reducedMotion;
      start = oldKey && !isReduced ? now : now - 1500;
      userCamera = false;
      if (oldFocus !== mode) labels.style.opacity = "0";
    }

    function exportPlate(event: Event) {
      if (!latest.current.home || latest.current.hidden) return;
      renderer.render(scene, camera);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const format = (event as CustomEvent).detail;
      const settings = latest.current.settings;
      canvas.width = format === "png" ? renderer.domElement.width : settings.density;
      canvas.height = Math.max(
        1,
        Math.round((canvas.width / camera.aspect) * (format === "png" ? 1 : 0.5)),
      );
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
      const link = document.createElement("a");
      link.download = "manas-particle-field." + format;
      if (format === "png") {
        link.href = canvas.toDataURL();
        link.click();
        return;
      }
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let text = "";
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = 4 * (y * canvas.width + x);
          const v = (0.213 * data[i] + 0.715 * data[i + 1] + 0.072 * data[i + 2]) / 255;
          text += settings.ramp[Math.round(v * (settings.ramp.length - 1))];
        }
        text += "\n";
      }
      link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    window.addEventListener("ascii-export", exportPlate);

    const projected = new T.Vector3();

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      if (document.hidden || latest.current.hidden || !inView) return;

      const p = latest.current;
      if (p.home && now >= nextFormationAt && !p.reducedMotion && !mediaReduced.matches) {
        homeFormation = (homeFormation + 1) % 4;
        nextFormationAt = now + 7600;
      }
      const k = p.home ? `home-${homeFormation}` : p.id || "global";
      if (
        k !== key ||
        lastSeparation !== p.settings.separation ||
        lastCategory !== p.category
      ) {
        layout(now, p);
      }

      const quality =
        p.quality === "Auto"
          ? avg > 30
            ? "Low"
            : el.clientWidth < 700
              ? "Medium"
              : "High"
          : p.quality;
      if (quality !== lastQuality) {
        lastQuality = quality;
        const ratio = Math.min(
          devicePixelRatio,
          quality === "Low" ? 1 : quality === "Medium" ? 1.4 : 2,
        );
        renderer.setPixelRatio(ratio);
        uni.ratio.value = ratio;
        resize();
      }

      const drawFraction =
        p.settings.particles *
        (quality === "Low" ? 0.45 : quality === "Medium" ? 0.72 : 1);
      geo.setDrawRange(0, Math.min(count, Math.round(count * Math.min(1, drawFraction * 1.15))));

      const isReduced = mediaReduced.matches || !!p.reducedMotion;
      const dur = isReduced ? 1 : 950;
      const t = Math.min(1, (now - start) / dur);
      const ease = T.MathUtils.smootherstep(t, 0, 1);

      uni.progress.value = t;
      uni.home.value = T.MathUtils.lerp(prevHome, p.home ? 1 : 0, ease);
      // Pause ambient particle wave while dragging/hovering a node or under reduced motion
      const pauseMotion = isReduced || (!p.home && (dragging || !!hoveredId));
      uni.time.value = pauseMotion ? uni.time.value : now * 0.001;
      uni.intensity.value = isReduced ? 0 : p.settings.intensity;
      uni.detail.value = 0.92;
      uni.particleBrightness.value = p.settings.particleBrightness;
      uni.resolution.value.set(
        el.clientWidth * renderer.getPixelRatio(),
        el.clientHeight * renderer.getPixelRatio(),
      );
      uni.brightness.value = p.settings.brightness;
      uni.contrast.value = p.settings.contrast;
      uni.invert.value = +p.settings.invert;
      uni.parallax.value = +p.settings.parallax;
      const cursorTarget = pointerInside ? pointer : new T.Vector2(-5, -5);
      uni.cursor.value.lerp(cursorTarget, pointerInside ? 0.2 : 0.055);
      pointerDiagnostic?.({ inside: pointerInside, input: pointer.toArray(), consumed: uni.cursor.value.toArray(), force: uni.intensity.value });

      if (!userCamera && !dragging) {
        camera.position.lerpVectors(begin.eye, end.eye, ease);
        orbit.target.lerpVectors(begin.at, end.at, ease);
        camera.fov = T.MathUtils.lerp(begin.fov, end.fov, ease);
        camera.updateProjectionMatrix();
      }

      orbit.enabled = !p.home;
      orbit.update();

      if (lines) {
        lines.material.opacity = (1 - uni.home.value) * p.settings.filamentOpacity * 1.9 * ease;
      }
      labels.style.opacity = String(T.MathUtils.smoothstep(t, 0.15, 0.65));

      // Project node anchors and perform hover detection + collision-free label placement
      let nextHovered: string | null = null;
      let minHoverDist = 26;

      const nodeAnchors = new Map<string, { ax: number; ay: number; az: number }>();
      for (const b of buttons) {
        const id = b.dataset.id!;
        const v3 = active.get(id);
        if (!v3) continue;
        projected.copy(v3).project(camera);
        const ax = (projected.x * 0.5 + 0.5) * el.clientWidth;
        const ay = (0.5 - projected.y * 0.5) * el.clientHeight;
        nodeAnchors.set(id, { ax, ay, az: projected.z });

        if (!p.home && projected.z >= -1 && projected.z <= 1) {
          const d = Math.hypot(ax - pointerPx.x, ay - pointerPx.y);
          if (d < minHoverDist) {
            minHoverDist = d;
            nextHovered = id;
          }
        }
      }

      if (nextHovered !== hoveredId) {
        hoveredId = nextHovered;
        latest.current.onHover?.(hoveredId);
      }
      if (!p.home) {
        el.style.cursor = hoveredId ? "pointer" : dragging ? "grabbing" : "grab";
      } else {
        el.style.cursor = "default";
      }

      const priorityOf = (b: HTMLButtonElement) => {
        const id = b.dataset.id!;
        if (id === mode) return 20;
        if (id === hoveredId) return 18;
        if (PROJECT_NODE_IDS.has(id)) return 10;
        if (signal.has(id)) return 9;
        if (children(mode).some((c) => c.id === id)) return 8;
        return 2;
      };

      const ranked = [...buttons].sort((a, b) => priorityOf(b) - priorityOf(a));
      const boxes: { x: number; y: number; w: number; h: number }[] = [];
      let maskIndex = 0;
      const ratio = renderer.getPixelRatio();
      const minVisible = p.settings.labels >= 0.65 ? Math.min(buttons.length, 10) : Math.min(buttons.length, 5);
      const limit = Math.max(minVisible, Math.round(buttons.length * p.settings.labels));

      for (const b of ranked) {
        const id = b.dataset.id!;
        const n = nodes.find((x) => x.id === id)!;
        const proj = nodeAnchors.get(id);
        if (!proj || (!mode && p.category !== "All" && p.category !== n.category)) {
          b.hidden = true;
          continue;
        }

        const isCurrent = id === mode;
        const isHovered = id === hoveredId;
        const isProject = PROJECT_NODE_IDS.has(id);
        const fontSize = isCurrent || isHovered ? 13.5 : 12.5;
        const rawW = Math.min(el.clientWidth - 32, n.title.length * fontSize * 0.62 + 30);
        const estH = 26;

        let x = Math.max(12, Math.min(el.clientWidth - rawW - 12, proj.ax + 10));
        let y = Math.max(12, Math.min(el.clientHeight - estH - 12, proj.ay - estH * 0.5));
        let overlap = false;

        const offsets: [number, number][] = [
          [18, -13],
          [18, 16],
          [16, -38],
          [-rawW - 16, -13],
          [-rawW / 2, -38],
          [-rawW / 2, 20],
        ];
        for (const [ox, oy] of offsets) {
          const cx = Math.max(12, Math.min(el.clientWidth - rawW - 12, proj.ax + ox));
          const cy = Math.max(12, Math.min(el.clientHeight - estH - 12, proj.ay + oy));
          overlap = boxes.some(
            (r) =>
              Math.abs(r.y - cy) < 27 &&
              cx < r.x + r.w + 10 &&
              r.x < cx + rawW + 10,
          );
          if (!overlap) {
            x = cx;
            y = cy;
            break;
          }
        }

        const offScreen =
          proj.az > 1 ||
          proj.az < -1 ||
          proj.ax < -20 ||
          proj.ax > el.clientWidth + 20 ||
          proj.ay < -20 ||
          proj.ay > el.clientHeight + 20;

        b.hidden =
          offScreen ||
          overlap ||
          (!isCurrent && !isHovered && !isProject && boxes.length >= limit);

        b.classList.toggle("current", isCurrent);
        b.classList.toggle("hovered", isHovered);
        b.style.opacity = isCurrent || isHovered ? "1" : "0.9";

        if (!b.hidden) {
          boxes.push({ x, y, w: rawW, h: estH });
          b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
          if (maskIndex < 32) {
            uni.labelMasks.value[maskIndex++].set(
              (x + rawW * 0.5) * ratio,
              (y + estH * 0.5) * ratio,
              Math.max(rawW * 0.6, 26) * ratio,
            );
          }
        }
      }
      uni.maskCount.value = maskIndex;

      renderer.render(scene, camera);

      if (prevTime && now - prevTime < 1000) {
        avg = 0.94 * avg + 0.06 * (now - prevTime);
      }
      prevTime = now;
      if (++tally % 60 === 0) {
        p.onStats(`${Math.round(geo.drawRange.count).toLocaleString()} points · ${avg.toFixed(1)} ms/frame`);
      }
    }

    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      ro.disconnect();
      window.removeEventListener("ascii-export", exportPlate);
      pointerTarget.removeEventListener("pointermove", onPointerMove);
      pointerTarget.removeEventListener("pointerleave", onPointerLeave);
      pointerDiagnostic?.(null);
      renderer.domElement.removeEventListener("pointerdown", onCanvasDown);
      renderer.domElement.removeEventListener("pointerup", onCanvasUp);
      if (props.controlsRef) props.controlsRef.current = null;
      orbit.dispose();
      geo.dispose();
      mat.dispose();
      lines?.geometry.dispose();
      lines?.material.dispose();
      renderer.dispose();
      el.replaceChildren();
    };
  }, []);

  return (
    <div
      className="organism"
      ref={host}
      style={{ visibility: props.hidden ? "hidden" : undefined }}
      data-home={props.home}
      aria-label={
        props.home
          ? "Interactive multi-domain computational particle field"
          : "Interactive three-dimensional knowledge network"
      }
    />
  );
}
