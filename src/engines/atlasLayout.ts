import { byId, nodes, type Topic } from "../core/data";

export type AtlasPoint = Readonly<{ x: number; y: number; z: number }>;
export type LayoutRecord = Pick<Topic, "id" | "parent" | "category">;

const ROOTS: Readonly<Record<string, AtlasPoint>> = {
  mathematics: { x: 10.8, y: 5.5, z: -3.8 },
  "competitive-programming": { x: -9.5, y: -6.3, z: -6.4 },
  "computer-science": { x: -11.2, y: 5.3, z: 2.8 },
  "programming-and-tools": { x: 9.4, y: -6.0, z: 5.2 },
  "projects-and-experimentation": { x: 0.5, y: 0.4, z: 12.0 },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function unit(id: string): AtlasPoint {
  const a = hash(`${id}:a`) / 4294967296;
  const b = hash(`${id}:b`) / 4294967296;
  const z = b * 1.72 - 0.86;
  const r = Math.sqrt(1 - z * z);
  return { x: Math.cos(a * Math.PI * 2) * r, y: Math.sin(a * Math.PI * 2) * r, z };
}

/** Identity-based hierarchy layout. Existing positions do not depend on array order or selection. */
export function buildAtlasLayout(records: readonly LayoutRecord[]): ReadonlyMap<string, AtlasPoint> {
  const lookup = new Map(records.map((record) => [record.id, record]));
  const positions = new Map<string, AtlasPoint>();
  const visiting = new Set<string>();

  function place(id: string): AtlasPoint {
    const cached = positions.get(id);
    if (cached) return cached;
    const record = lookup.get(id);
    if (!record) throw new Error(`Missing atlas topic ${id}`);
    if (visiting.has(id)) throw new Error(`Cyclic atlas hierarchy at ${id}`);
    visiting.add(id);

    let point: AtlasPoint;
    if (!record.parent) {
      point = ROOTS[id] ?? (() => {
        const direction = unit(id);
        return { x: direction.x * 14, y: direction.y * 14, z: direction.z * 14 };
      })();
    } else {
      const parent = place(record.parent);
      let depth = 0;
      let cursor: LayoutRecord | undefined = record;
      while (cursor?.parent) {
        depth++;
        cursor = lookup.get(cursor.parent);
      }
      const direction = unit(id);
      const radius = depth === 1 ? 4.25 : depth === 2 ? 1.92 : Math.max(0.52, 1.1 / Math.sqrt(depth - 1));
      const jitter = 0.82 + (hash(`${id}:radius`) / 4294967296) * 0.36;
      point = {
        x: parent.x + direction.x * radius * jitter,
        y: parent.y + direction.y * radius * jitter,
        z: parent.z + direction.z * radius * jitter,
      };
    }
    positions.set(id, point);
    visiting.delete(id);
    return point;
  }

  records.forEach((record) => place(record.id));
  return positions;
}

export const atlasLayout = buildAtlasLayout(nodes);

export const atlasBounds = (() => {
  const all = [...atlasLayout.values()];
  return {
    minX: Math.min(...all.map((p) => p.x)), maxX: Math.max(...all.map((p) => p.x)),
    minY: Math.min(...all.map((p) => p.y)), maxY: Math.max(...all.map((p) => p.y)),
    minZ: Math.min(...all.map((p) => p.z)), maxZ: Math.max(...all.map((p) => p.z)),
  };
})();

export function atlasPath(id: string | null): string[] {
  const path: string[] = [];
  const seen = new Set<string>();
  while (id && byId.has(id) && !seen.has(id)) {
    seen.add(id);
    path.unshift(id);
    id = byId.get(id)?.parent ?? null;
  }
  return path;
}
