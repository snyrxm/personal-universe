import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { byId, children, edges, nodes, roots } from "../core/data";
import { domainStyleFor } from "../core/domains";
import { atlasLayout, atlasPath, type AtlasPoint } from "./atlasLayout";

export interface AtlasCameraState {
  target: AtlasPoint;
  eye: AtlasPoint;
  distance: number;
}

export interface AtlasCameraActions {
  zoomIn: () => void;
  zoomOut: () => void;
  fitMap: () => void;
  focusAt: (point: AtlasPoint) => void;
}

interface Props {
  selected: string | null;
  hovered?: string | null;
  category: string;
  quality: string;
  reduced: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onCamera: (state: AtlasCameraState) => void;
  onStats: (stats: string) => void;
  controlsRef: React.MutableRefObject<AtlasCameraActions | null>;
}

const nodeIndex = new Map(nodes.map((n, i) => [n.id, i]));
const pos = nodes.map((n) => {
  const p = atlasLayout.get(n.id)!;
  return new T.Vector3(p.x, p.y, p.z);
});
const neutral = new T.Color("#a8aab1");
const origin = new T.Vector3();
let storedCamera: { eye: T.Vector3; target: T.Vector3 } | null = null;

const pointVertex = `
attribute float pointSize;
attribute float alpha;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(pointSize * 46.0 / max(2.0, -mv.z), 2.0, 24.0);
  vColor = color;
  vAlpha = alpha;
}`;
const pointFragment = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float radius = length(gl_PointCoord - vec2(.5));
  float core = 1.0 - smoothstep(.05, .21, radius);
  float halo = (1.0 - smoothstep(.15, .5, radius)) * .18;
  float a = (core + halo) * vAlpha;
  if (a < .01) discard;
  gl_FragColor = vec4(vColor, a);
}`;

function snapshot(camera: T.PerspectiveCamera, controls: OrbitControls): AtlasCameraState {
  return {
    target: { x: controls.target.x, y: controls.target.y, z: controls.target.z },
    eye: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
    distance: camera.position.distanceTo(controls.target),
  };
}

export function KnowledgeField(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      el.textContent = "3D view unavailable. Search or browse the topic list to explore.";
      return;
    }
    renderer.setClearColor(0x07080b, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, props.quality === "Low" ? 1 : 1.6));
    el.appendChild(renderer.domElement);
    const labelLayer = document.createElement("div");
    labelLayer.className = "atlas-label-layer";
    el.appendChild(labelLayer);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(46, 1, .1, 200);
    const viewportScale = () => Math.min(2.5, Math.max(1, 1.1 / (el.clientWidth / Math.max(1, el.clientHeight))));
    const initial = latest.current.selected ? pos[nodeIndex.get(latest.current.selected) ?? 0] : origin;
    const initialDist = latest.current.selected ? (roots.some((n) => n.id === latest.current.selected) ? 22 : 13.5) : 45;
    camera.position.copy(storedCamera?.eye ?? initial.clone().add(new T.Vector3(0, 1.5, initialDist * viewportScale())));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(storedCamera?.target ?? initial);
    controls.enableDamping = !latest.current.reduced;
    controls.dampingFactor = .08;
    controls.minDistance = 2;
    controls.maxDistance = 145;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.update();

    const vertexPositions = new Float32Array(nodes.length * 3);
    const pointColors = new Float32Array(nodes.length * 3);
    const pointSizes = new Float32Array(nodes.length);
    const pointAlpha = new Float32Array(nodes.length);
    pos.forEach((p, i) => p.toArray(vertexPositions, i * 3));
    const pointsGeo = new T.BufferGeometry();
    pointsGeo.setAttribute("position", new T.BufferAttribute(vertexPositions, 3));
    pointsGeo.setAttribute("color", new T.BufferAttribute(pointColors, 3));
    pointsGeo.setAttribute("pointSize", new T.BufferAttribute(pointSizes, 1));
    pointsGeo.setAttribute("alpha", new T.BufferAttribute(pointAlpha, 1));
    const pointMat = new T.ShaderMaterial({ vertexShader: pointVertex, fragmentShader: pointFragment, transparent: true, depthWrite: false, vertexColors: true, blending: T.NormalBlending });
    const pointCloud = new T.Points(pointsGeo, pointMat);
    pointCloud.frustumCulled = false;
    scene.add(pointCloud);

    // Small, explicitly decorative satellites stay attached to real topic positions.
    const satelliteCount = 9;
    const satellitesGeo = new T.BufferGeometry();
    const satellitePositions = new Float32Array(nodes.length * satelliteCount * 3);
    const satelliteColors = new Float32Array(satellitePositions.length);
    const satelliteSizes = new Float32Array(nodes.length * satelliteCount).fill(3.6);
    const satelliteAlpha = new Float32Array(nodes.length * satelliteCount);
    pos.forEach((center, i) => {
      for (let j = 0; j < satelliteCount; j++) {
        const a = i * 31.771 + j * 2.399;
        const r = .11 + j / satelliteCount * .32;
        const k = (i * satelliteCount + j) * 3;
        satellitePositions[k] = center.x + Math.cos(a) * r;
        satellitePositions[k + 1] = center.y + Math.sin(a) * r;
        satellitePositions[k + 2] = center.z + Math.sin(a * .73) * r;
      }
    });
    satellitesGeo.setAttribute("position", new T.BufferAttribute(satellitePositions, 3));
    satellitesGeo.setAttribute("color", new T.BufferAttribute(satelliteColors, 3));
    satellitesGeo.setAttribute("pointSize", new T.BufferAttribute(satelliteSizes, 1));
    satellitesGeo.setAttribute("alpha", new T.BufferAttribute(satelliteAlpha, 1));
    const satellites = new T.Points(satellitesGeo, pointMat);
    satellites.frustumCulled = false;
    scene.add(satellites);

    const edgeSegments = 5;
    const edgePositions = new Float32Array(edges.length * edgeSegments * 2 * 3);
    const edgeColors = new Float32Array(edgePositions.length);
    edges.forEach(([a, b], i) => {
      const delta = pos[b].clone().sub(pos[a]);
      const side = delta.clone().cross(new T.Vector3(0, 0, 1));
      if (side.lengthSq() < .01) side.copy(delta).cross(new T.Vector3(0, 1, 0));
      side.normalize().multiplyScalar(Math.min(1.6, delta.length() * .12) * (i % 2 ? 1 : -1));
      const mid = pos[a].clone().lerp(pos[b], .5).add(side);
      const curve = new T.QuadraticBezierCurve3(pos[a], mid, pos[b]);
      for (let s = 0; s < edgeSegments; s++) {
        curve.getPoint(s / edgeSegments).toArray(edgePositions, (i * edgeSegments + s) * 6);
        curve.getPoint((s + 1) / edgeSegments).toArray(edgePositions, (i * edgeSegments + s) * 6 + 3);
      }
    });
    const edgeGeo = new T.BufferGeometry();
    edgeGeo.setAttribute("position", new T.BufferAttribute(edgePositions, 3));
    edgeGeo.setAttribute("color", new T.BufferAttribute(edgeColors, 3));
    const edgeMat = new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .46, depthWrite: false });
    scene.add(new T.LineSegments(edgeGeo, edgeMat));

    const rootSet = new Set(roots.map((n) => n.id));
    let selected = "";
    let category = "";
    let hover = "";
    let targetTransition: { fromEye: T.Vector3; fromTarget: T.Vector3; toEye: T.Vector3; toTarget: T.Vector3; started: number } | null = null;
    let lastLabels = 0;
    let lastCamera = 0;
    let frame = 0;
    let visible = true;
    let pointerDown: { x: number; y: number } | null = null;
    let pointerHover: string | null = null;
    let lastFrame = 0;
    let frameAverage = 16;
    let lastQuality = props.quality;

    const mapColor = (i: number) => new T.Color(domainStyleFor(nodes[i].category).color);
    const palette = nodes.map((_, i) => mapColor(i));

    function updateEmphasis() {
      const focus = latest.current.selected;
      const path = new Set(atlasPath(focus));
      const childSet = new Set(focus ? children(focus).map((n) => n.id) : []);
      const related = new Set<string>();
      if (focus) {
        const fi = nodeIndex.get(focus);
        edges.forEach(([a, b]) => {
          if (a === fi) related.add(nodes[b].id);
          if (b === fi) related.add(nodes[a].id);
        });
      }
      const h = latest.current.hovered;
      nodes.forEach((n, i) => {
        const chosen = n.id === focus;
        const onPath = path.has(n.id);
        const child = childSet.has(n.id);
        const linked = related.has(n.id);
        const dimCategory = latest.current.category !== "All" && n.category !== latest.current.category && !chosen && !onPath && !child;
        const weight = chosen ? 1 : n.id === h ? 1 : onPath ? .96 : child ? .86 : linked ? .7 : rootSet.has(n.id) ? .88 : focus ? .32 : .66;
        const color = palette[i].clone().lerp(neutral, focus && !onPath && !child ? .28 : .08).multiplyScalar(dimCategory ? .42 : weight);
        color.toArray(pointColors, i * 3);
        pointAlpha[i] = dimCategory ? .35 : chosen ? 1 : onPath || child || n.id === h ? 1 : focus ? .75 : .92;
        pointSizes[i] = chosen ? 27 : n.id === h ? 23 : rootSet.has(n.id) ? 19 : onPath ? 17 : child ? 15 : 11;
        for (let j = 0; j < satelliteCount; j++) {
          const index = i * satelliteCount + j;
          color.toArray(satelliteColors, index * 3);
          satelliteAlpha[index] = (dimCategory ? .08 : focus && !onPath && !child ? .12 : .24) * (j % 3 === 0 ? 1.5 : 1);
        }
      });
      edges.forEach(([a, b], i) => {
        const na = nodes[a], nb = nodes[b];
        const emphasized = focus && (na.id === focus || nb.id === focus || (path.has(na.id) && path.has(nb.id)));
        const near = focus && (childSet.has(na.id) || childSet.has(nb.id));
        const dim = latest.current.category !== "All" && na.category !== latest.current.category && nb.category !== latest.current.category && !emphasized;
        const weight = dim ? .035 : emphasized ? .68 : near ? .32 : focus ? .06 : .16;
        for (let s = 0; s < edgeSegments; s++) {
          palette[a].clone().multiplyScalar(weight).toArray(edgeColors, (i * edgeSegments + s) * 6);
          palette[b].clone().multiplyScalar(weight).toArray(edgeColors, (i * edgeSegments + s) * 6 + 3);
        }
      });
      pointsGeo.attributes.color.needsUpdate = true;
      pointsGeo.attributes.pointSize.needsUpdate = true;
      pointsGeo.attributes.alpha.needsUpdate = true;
      edgeGeo.attributes.color.needsUpdate = true;
      satellitesGeo.attributes.color.needsUpdate = true;
      satellitesGeo.attributes.alpha.needsUpdate = true;
      selected = focus ?? "";
      category = latest.current.category;
      hover = h ?? "";
    }

    function focusAt(point: AtlasPoint, distance = 9) {
      const toTarget = new T.Vector3(point.x, point.y, point.z);
      const offset = camera.position.clone().sub(controls.target).normalize();
      if (offset.lengthSq() < .1) offset.set(.2, .15, 1).normalize();
      const toEye = toTarget.clone().addScaledVector(offset, distance * viewportScale());
      if (latest.current.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        controls.target.copy(toTarget); camera.position.copy(toEye); controls.update();
      } else {
        targetTransition = { fromEye: camera.position.clone(), fromTarget: controls.target.clone(), toEye, toTarget, started: performance.now() };
      }
    }

    function zoom(factor: number) {
      targetTransition = null;
      const delta = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      delta.setLength(T.MathUtils.clamp(delta.length(), controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(delta);
      controls.update();
    }

    latest.current.controlsRef.current = {
      zoomIn: () => zoom(.76), zoomOut: () => zoom(1.3),
      fitMap: () => focusAt({ x: 0, y: 0, z: 1 }, 45),
      focusAt: (point) => focusAt(point, Math.max(9, camera.position.distanceTo(controls.target) / viewportScale())),
    };

    let lastScale = viewportScale();
    function resize() {
      const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
      const nextScale = viewportScale();
      if (Math.abs(nextScale - lastScale) > .01) {
        camera.position.sub(controls.target).multiplyScalar(nextScale / lastScale).add(controls.target);
        lastScale = nextScale;
      }
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(el); resize();
    const io = new IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); }, { threshold: .01 });
    io.observe(el);

    const ray = new T.Raycaster();
    ray.params.Points.threshold = .48;
    const ndc = new T.Vector2();
    function pick(event: PointerEvent): string | null {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(pointCloud)[0];
      return hit?.index === undefined ? null : nodes[hit.index].id;
    }
    function move(event: PointerEvent) {
      if (pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 5) return;
      const id = pick(event);
      if (id !== pointerHover) { pointerHover = id; latest.current.onHover(id); }
      renderer.domElement.style.cursor = id ? "pointer" : "grab";
    }
    function down(event: PointerEvent) { pointerDown = { x: event.clientX, y: event.clientY }; }
    function up(event: PointerEvent) {
      if (pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) < 5) {
        const id = pick(event); if (id) latest.current.onSelect(id);
      }
      pointerDown = null;
    }
    function leave() { pointerHover = null; latest.current.onHover(null); pointerDown = null; }
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointerleave", leave);
    controls.addEventListener("start", () => { targetTransition = null; });

    const labels = new Map<string, HTMLButtonElement>();
    function drawLabels() {
      const focus = latest.current.selected;
      const ids = [focus, latest.current.hovered, ...atlasPath(focus), ...roots.map((n) => n.id), ...(focus ? children(focus).map((n) => n.id) : [])].filter((id): id is string => !!id);
      const order = [...new Set(ids)].slice(0, 28);
      const occupied: { left: number; top: number; right: number; bottom: number }[] = [];
      const w = el.clientWidth, h = el.clientHeight;
      for (const id of order) {
        const i = nodeIndex.get(id); if (i === undefined) continue;
        const projected = pos[i].clone().project(camera);
        let label = labels.get(id);
        if (!label) {
          label = document.createElement("button"); label.type = "button"; label.className = "atlas-node-label";
          label.textContent = byId.get(id)!.title; label.onclick = () => latest.current.onSelect(id);
          labelLayer.appendChild(label); labels.set(id, label);
        }
        const x = (projected.x + 1) * w / 2, y = (1 - projected.y) * h / 2;
        const width = Math.min(190, Math.max(76, label.textContent!.length * 6.3 + 20));
        const box = { left: x + 10, top: y - 10, right: x + 10 + width, bottom: y + 12 };
        const inside = projected.z > -1 && projected.z < 1 && box.left > 6 && box.right < w - 6 && box.top > 4 && box.bottom < h - 4;
        const overlap = occupied.some((o) => !(box.right + 6 < o.left || box.left - 6 > o.right || box.bottom + 4 < o.top || box.top - 4 > o.bottom));
        const show = inside && (!overlap || id === focus);
        label.hidden = !show;
        label.dataset.selected = String(id === focus);
        label.dataset.root = String(rootSet.has(id));
        if (show) { label.style.transform = `translate3d(${box.left}px,${box.top}px,0)`; occupied.push(box); }
      }
      for (const [id, label] of labels) if (!order.includes(id)) { label.remove(); labels.delete(id); }
    }

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      if (document.hidden || !visible) return;
      if (latest.current.quality !== lastQuality) {
        lastQuality = latest.current.quality;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lastQuality === "Low" ? 1 : lastQuality === "Medium" ? 1.3 : 1.6));
        resize();
      }
      if (latest.current.selected !== selected || latest.current.category !== category || (latest.current.hovered ?? "") !== hover) {
        const next = latest.current.selected;
        if (next !== selected) {
          const point = next ? atlasLayout.get(next) : { x: 0, y: 0, z: 1 };
          if (point) focusAt(point, next ? (roots.some((n) => n.id === next) ? 22 : 13.5) : 45);
        }
        updateEmphasis();
      }
      if (targetTransition) {
        const t = Math.min(1, (now - targetTransition.started) / 950);
        const eased = t * t * (3 - 2 * t);
        camera.position.copy(targetTransition.fromEye).lerp(targetTransition.toEye, eased);
        controls.target.copy(targetTransition.fromTarget).lerp(targetTransition.toTarget, eased);
        if (t >= 1) targetTransition = null;
      }
      controls.update();
      renderer.render(scene, camera);
      if (now - lastLabels > 85) { drawLabels(); lastLabels = now; }
      if (now - lastCamera > 160) { latest.current.onCamera(snapshot(camera, controls)); lastCamera = now; }
      if (lastFrame) frameAverage = frameAverage * .92 + (now - lastFrame) * .08;
      lastFrame = now;
      if (Math.floor(now / 1100) !== Math.floor((now - 17) / 1100)) latest.current.onStats(`${nodes.length} TOPICS · ${frameAverage.toFixed(1)} MS/FRAME`);
    }
    updateEmphasis(); animate(performance.now());

    return () => {
      storedCamera = { eye: camera.position.clone(), target: controls.target.clone() };
      cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointerleave", leave);
      pointsGeo.dispose(); satellitesGeo.dispose(); pointMat.dispose(); edgeGeo.dispose(); edgeMat.dispose(); renderer.dispose();
      el.replaceChildren(); if (latest.current.controlsRef.current) latest.current.controlsRef.current = null;
    };
  }, []);

  return <div className="knowledge-field" ref={host} aria-label="Interactive three-dimensional knowledge atlas" />;
}
