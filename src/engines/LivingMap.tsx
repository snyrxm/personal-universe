import { useMemo } from "react";
import { ancestry, categories, edges, nodes } from "../core/data";
import { domainStyleFor } from "../core/domains";
import { atlasBounds, atlasLayout, atlasPath, type AtlasPoint } from "./atlasLayout";
import type { AtlasCameraState } from "./KnowledgeField";

const frame = { x: 9, y: 8, width: 162, height: 96 };
const spanX = Math.max(1, atlasBounds.maxX - atlasBounds.minX);
const spanY = Math.max(1, atlasBounds.maxY - atlasBounds.minY);
const project = (p: AtlasPoint) => ({ x: frame.x + (p.x - atlasBounds.minX) / spanX * frame.width, y: frame.y + (1 - (p.y - atlasBounds.minY) / spanY) * frame.height });
const unproject = (x: number, y: number): AtlasPoint => ({ x: atlasBounds.minX + (x - frame.x) / frame.width * spanX, y: atlasBounds.minY + (1 - (y - frame.y) / frame.height) * spanY, z: 0 });

export function LivingMap({ id, hoveredId, visit, onFitMap, onFocusPoint, camera }: {
  id: string | null;
  hoveredId?: string | null;
  visit: (id: string | null) => void;
  onFitMap?: () => void;
  onFocusPoint?: (point: AtlasPoint) => void;
  camera?: AtlasCameraState | null;
}) {
  const parent = ancestry(id).at(-2) ?? null;
  const path = new Set(atlasPath(id));
  const points = useMemo(() => nodes.map((n) => project(atlasLayout.get(n.id)!)), []);
  const center = camera ? project(camera.target) : null;
  const direction = camera ? { x: camera.eye.x - camera.target.x, y: camera.eye.y - camera.target.y } : null;
  const length = direction ? Math.hypot(direction.x, direction.y) : 0;
  const radius = camera ? Math.max(3, Math.min(34, camera.distance * Math.tan(23 * Math.PI / 180) * frame.width / spanX)) : 0;
  return <div className="minimap-card" aria-label="Full knowledge atlas overview">
    <div className="minimap-svg-wrap"><svg viewBox="0 0 180 112" role="img" aria-label="All knowledge topics in stable atlas coordinates, selected path, and camera focus region" onClick={(event) => {
      if (!onFocusPoint || (event.target !== event.currentTarget && (event.target as Element).tagName !== "rect")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      onFocusPoint(unproject((event.clientX - rect.left) / rect.width * 180, (event.clientY - rect.top) / rect.height * 112));
    }}>
      <rect x={frame.x} y={frame.y} width={frame.width} height={frame.height} fill="#0b0c10" stroke="#33343a" />
      {edges.map(([a, b], i) => { const active = !!id && path.has(nodes[a].id) && path.has(nodes[b].id); return <line key={i} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} stroke={active ? "#e8e9ef" : "#51535b"} strokeWidth={active ? 1.05 : .38} strokeOpacity={active ? .86 : .28} pointerEvents="none" />; })}
      {center && <g pointerEvents="none" aria-hidden="true"><circle cx={center.x} cy={center.y} r={radius} fill="none" stroke="#c4c8cf" strokeWidth=".8" strokeDasharray="2 3" opacity=".55" />{direction && length > .01 && <line x1={center.x} y1={center.y} x2={center.x + direction.x / length * 10} y2={center.y - direction.y / length * 10} stroke="#f0f2f6" strokeWidth="1" />}<circle cx={center.x} cy={center.y} r="2" fill="#fff" /></g>}
      {nodes.map((n, i) => { const focus = n.id === id, active = path.has(n.id), root = !n.parent, hovered = n.id === hoveredId, color = domainStyleFor(n.category).color; return <g key={n.id} className="minimap-node" role={focus || root || hovered ? "button" : undefined} tabIndex={focus || root || hovered ? 0 : -1} aria-label={focus || root || hovered ? `Focus ${n.title}` : undefined} onClick={(event) => { event.stopPropagation(); visit(n.id); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); visit(n.id); } }}>
        {(focus || hovered) && <circle cx={points[i].x} cy={points[i].y} r="5" fill="none" stroke={color} strokeWidth="1" />}
        <circle cx={points[i].x} cy={points[i].y} r={focus ? 3.3 : root ? 2.5 : active ? 1.9 : 1.15} fill={color} fillOpacity={focus || root || active ? 1 : .56}><title>{n.title}</title></circle>
      </g>; })}
    </svg></div>
    <div className="minimap-actions"><button type="button" className="minimap-btn" title="Fit all topics in the camera" onClick={onFitMap}>Fit all</button>{parent && <button type="button" className="minimap-btn" onClick={() => visit(parent.id)}>← {parent.title}</button>}
      <select aria-label="Jump to discipline or topic" className="minimap-select" value="" onChange={(e) => { if (e.target.value) visit(e.target.value); }}><option value="">Jump to topic…</option>{categories.map((category) => <optgroup key={category} label={category}>{nodes.filter((n) => n.category === category).map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}</optgroup>)}</select>
    </div>
  </div>;
}
