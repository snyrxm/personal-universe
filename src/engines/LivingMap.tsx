import { useMemo } from "react";
import type { Vector3 } from "three";
import { ancestry, categories, edges, nodes } from "../core/data";
import { domainStyleFor } from "../core/domains";
import { anchors, neighborhood } from "./anatomy";

function projectPoint(v: Vector3, bounds: { minX: number; spanX: number; minY: number; spanY: number }) {
  const nx = (v.x - bounds.minX) / bounds.spanX;
  const ny = 1 - (v.y - bounds.minY) / bounds.spanY;
  return [18 + nx * 144, 14 + ny * 84] as const;
}

export function LivingMap({
  id,
  hoveredId,
  visit,
  onFitMap,
}: {
  id: string | null;
  hoveredId?: string | null;
  visit: (id: string | null) => void;
  onFitMap?: () => void;
}) {
  const chain = ancestry(id);
  const parentTopic = chain.at(-2) ?? null;

  const { projectedNodes, projectedEdges, activeId } = useMemo(() => {
    const visible = neighborhood(id);
    const map = anchors(id, 1.15);
    const pts = visible.map((n) => map.get(n.id)!);

    let minX = -4,
      maxX = 4,
      minY = -3,
      maxY = 3;
    if (pts.length) {
      minX = Math.min(...pts.map((p) => p.x)) - 0.8;
      maxX = Math.max(...pts.map((p) => p.x)) + 0.8;
      minY = Math.min(...pts.map((p) => p.y)) - 0.8;
      maxY = Math.max(...pts.map((p) => p.y)) + 0.8;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const bounds = { minX, spanX, minY, spanY };

    const indexMap = new Map(visible.map((n) => [n.id, projectPoint(map.get(n.id)!, bounds)]));

    const pNodes = visible.map((n) => {
      const [cx, cy] = indexMap.get(n.id)!;
      const d = domainStyleFor(n.category);
      return {
        id: n.id,
        title: n.title,
        cx,
        cy,
        color: d.color,
        isFocus: n.id === id,
        isHovered: n.id === hoveredId,
      };
    });

    const pEdges: { x1: number; y1: number; x2: number; y2: number; highlight: boolean }[] = [];
    if (!id) {
      // Connect domain hubs that have direct or transitive bridge edges in the catalog
      for (let i = 0; i < visible.length; i++) {
        for (let j = i + 1; j < visible.length; j++) {
          const a = visible[i],
            b = visible[j];
          const pa = indexMap.get(a.id),
            pb = indexMap.get(b.id);
          if (pa && pb) {
            pEdges.push({ x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], highlight: false });
          }
        }
      }
    } else {
      for (const [ai, bi] of edges) {
        const na = nodes[ai],
          nb = nodes[bi];
        const pa = indexMap.get(na.id),
          pb = indexMap.get(nb.id);
        if (pa && pb) {
          pEdges.push({
            x1: pa[0],
            y1: pa[1],
            x2: pb[0],
            y2: pb[1],
            highlight: na.id === id || nb.id === id || na.id === hoveredId || nb.id === hoveredId,
          });
        }
      }
    }

    return { projectedNodes: pNodes, projectedEdges: pEdges, activeId: id };
  }, [id, hoveredId]);

  return (
    <div className="minimap-card" aria-label="Knowledge map overview">
      <div className="minimap-svg-wrap">
        <svg viewBox="0 0 180 112" role="img" aria-label="Active graph neighborhood coordinates">
          <rect
            x="8"
            y="8"
            width="164"
            height="96"
            rx="4"
            fill="none"
            stroke="#2a2a2a"
            strokeDasharray="3 3"
          />
          {projectedEdges.map((e, i) => (
            <line
              key={i}
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke={e.highlight ? "#f5f5f5" : "#404040"}
              strokeWidth={e.highlight ? 1.15 : 0.7}
              strokeOpacity={e.highlight ? 0.72 : 0.45}
            />
          ))}
          {projectedNodes.map((n) => (
            <g
              key={n.id}
              className="minimap-node"
              onClick={() => visit(n.id)}
              role="button"
              tabIndex={-1}
              aria-label={`Jump to ${n.title}`}
            >
              {(n.isFocus || n.isHovered) && (
                <circle
                  cx={n.cx}
                  cy={n.cy}
                  r={n.isFocus ? 7.5 : 6}
                  fill="none"
                  stroke={n.color}
                  strokeWidth="1.2"
                  strokeOpacity="0.9"
                />
              )}
              <circle
                cx={n.cx}
                cy={n.cy}
                r={n.isFocus ? 4.2 : activeId ? 2.6 : 3.6}
                fill={n.color}
                fillOpacity={n.isFocus || n.isHovered || !activeId ? 1 : 0.78}
              >
                <title>{n.title}</title>
              </circle>
            </g>
          ))}
        </svg>
      </div>

      <div className="minimap-actions">
        <button
          type="button"
          className="minimap-btn"
          title="Fit full knowledge map and reset camera"
          onClick={() => {
            if (activeId) visit(null);
            onFitMap?.();
          }}
        >
          Fit map
        </button>

        {parentTopic && (
          <button
            type="button"
            className="minimap-btn"
            title={`Return to ${parentTopic.title}`}
            onClick={() => visit(parentTopic.id)}
          >
            ← {parentTopic.title}
          </button>
        )}

        <select
          aria-label="Jump to discipline or nearby topic"
          className="minimap-select"
          value=""
          onChange={(e) => {
            if (e.target.value) visit(e.target.value);
          }}
        >
          <option value="">Jump to topic…</option>
          {id && (
            <optgroup label="Connected topics">
              {neighborhood(id)
                .slice(1)
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
            </optgroup>
          )}
          <optgroup label="All disciplines">
            {categories.map((c) => {
              const root = nodes.find((n) => n.category === c && !n.parent)!;
              return (
                <option key={c} value={root.id}>
                  {c}
                </option>
              );
            })}
          </optgroup>
        </select>
      </div>
    </div>
  );
}
