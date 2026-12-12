import {OwnerActivity} from "../components/OwnerActivity";
import { useMemo, useState } from "react";
import { recordsFor, snapshots, type EventRecord } from "../core/activity";

const DAY = 86400000;
const utc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const metricDefinitions = [
  ["Study minutes", (e: EventRecord) => e.kind === "study" ? (e.hours ?? 0) * 60 : 0],
  ["Learning sessions", (e: EventRecord) => Number(e.kind === "study")],
  ["Distinct problems solved", (e: EventRecord) => Number(e.firstSolve === true)],
  ["Cumulative solves", (e: EventRecord) => Number(e.firstSolve === true)],
  ["Submissions", (e: EventRecord) => Number(e.kind === "submission")],
  ["Contest participation", (e: EventRecord) => Number(e.kind === "contest")],
  ["Contest rating", (e: EventRecord) => e.rating ?? 0],
  ["Concepts completed", (e: EventRecord) => Number(e.kind === "completion")],
  ["Study sessions", (e: EventRecord) => Number(e.kind === "study")],
  ["Study hours", (e: EventRecord) => e.hours ?? 0],
  ["Milestones", (e: EventRecord) => Number(e.kind === "milestone")],
  ["Activity records", () => 1],
] as const;

export function Activity({ id }: { id: string }) {
  const records = useMemo(() => recordsFor(id), [id]);
  const [range, setRange] = useState("All");
  const [source, setSource] = useState("All");
  const [chosen, setChosen] = useState("");
  const [selected, setSelected] = useState("");
  const [period, setPeriod] = useState("Day");
  const [heatKind, setHeatKind] = useState("all");

  if (!records.length) return <OwnerActivity topic={id} records={records} />;

  const filtered = records.filter((e) => source === "All" || e.platform === source);
  const options = metricDefinitions.filter(([, value]) => filtered.some((e) => value(e) > 0));
  const [metric, value] =
    options.find(([name]) => name === chosen) ?? options[0] ?? metricDefinitions.at(-1)!;
  const end = filtered.length && filtered.every(e=>e.platform==='Personal') ? Math.max(...filtered.map(e=>Date.parse(e.at.slice(0,10)))) : Date.parse(utc(Date.now()));
  const start =
    range === "All"
      ? Math.min(end, ...filtered.map((e) => Date.parse(e.at.slice(0, 10))))
      : end - (Number(range) - 1) * DAY;
  const days = Math.round((end - start) / DAY) + 1;

  const groups = new Map<string, EventRecord[]>();
  for (const e of filtered) {
    const day = e.at.slice(0, 10);
    groups.set(day, [...(groups.get(day) ?? []), e]);
  }

  const sources = [...new Set(filtered.map((e) => e.platform))];
  const covered = (date: string) =>
    sources.length > 0 &&
    sources.every((name) => {
      const s = snapshots[name];
      return (
        s?.coverageStart &&
        date > s.coverageStart.slice(0, 10) &&
        s.syncedAt &&
        date < s.syncedAt.slice(0, 10)
      );
    });

  const series = Array.from({ length: days }, (_, i) => {
    const date = utc(start + i * DAY);
    const items = groups.get(date) ?? [];
    return { date, items, known: items.length > 0 || covered(date) };
  });

  const buckets = period === "Week" ? 7 : 1;
  let cumulative = filtered.filter(
    (e) => e.firstSolve && e.at.slice(0, 10) < utc(start),
  ).length;

  const points = series.flatMap((day, i) => {
    if (i % buckets) return [];
    const group = series.slice(i, i + buckets);
    const items = group.flatMap((d) => d.items);
    const sum = items.reduce((s, e) => s + value(e), 0);
    cumulative += sum;
    const rating = items.filter((e) => e.rating !== undefined).at(-1)?.rating;
    return [
      {
        date: day.date,
        last: group.at(-1)!.date,
        n:
          metric === "Cumulative solves"
            ? cumulative
            : metric === "Contest rating"
              ? rating
              : sum,
        known: group.some((d) => d.known),
      },
    ];
  });

  const max = Math.max(1, ...points.map((p) => p.n ?? 0));
  const x = (i: number) => 28 + (672 * i) / Math.max(1, points.length - 1);
  const y = (n: number) => 104 - (84 * n) / max;

  let pen = false;
  const path = points
    .map((p, i) => {
      if (p.n === undefined || !p.known) {
        if (metric !== "Contest rating") pen = false;
        return "";
      }
      const seg = (pen ? "L" : "M") + x(i) + " " + y(p.n);
      pen = true;
      return seg;
    })
    .join(" ");

  const inspect =
    selected && selected >= utc(start) && selected <= utc(end)
      ? selected
      : series.filter((d) => d.items.length).at(-1)?.date ?? utc(end);
  const heatItems = (items: EventRecord[]) =>
    items.filter((e) =>
      heatKind === "all" ? true : heatKind === "solves" ? e.firstSolve : e.kind === heatKind,
    );
  const daily = heatItems(groups.get(inspect) ?? []);

  return (
    <section className="dossier-section activity-instrument" aria-labelledby="activity-over-time">
      <div className="activity-head">
        <div>
          <p className="mono-meta section-label">TIMELINE &amp; CALENDAR · UTC</p>
          <OwnerActivity topic={id} records={records} />
          <h2 id="activity-over-time">Activity over time</h2>
        </div>
      </div>

      <div className="activity-filters">
        <label>
          <span>Range</span>
          <select aria-label="Range" value={range} onChange={(e) => setRange(e.target.value)}>
            {["7", "30", "90", "365", "All"].map((n) => (
              <option key={n} value={n}>
                {n === "All" ? "All time" : `${n} days`}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Source</span>
          <select aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)}>
            {["All", ...new Set(records.map((e) => e.platform))].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Measure</span>
          <select aria-label="Measure" value={metric} onChange={(e) => setChosen(e.target.value)}>
            {options.map(([n]) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Interval</span>
          <select aria-label="Interval" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="Day">Day</option>
            <option value="Week">Week</option>
          </select>
        </label>
      </div>

      <svg
        className="activity-chart"
        viewBox="0 0 720 124"
        role="img"
        aria-label={`${metric} over time`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.max(
            0,
            Math.min(
              points.length - 1,
              Math.round((((e.clientX - r.left) / r.width) * 720 - 28) / 672 * (points.length - 1)),
            ),
          );
          setSelected(points[i].date);
        }}
      >
        {[0, 0.5, 1].map((n) => (
          <g key={n}>
            <path d={`M28 ${y(max * n)} H702`} stroke="#e1e1e1" />
            <text x="0" y={y(max * n) + 3}>
              {Number((max * n).toFixed(1))}
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="#111111" strokeWidth="1.8" />
        {points.map(
          (p, i) =>
            p.known &&
            p.n !== undefined &&
            p.n > 0 &&
            (metric !== "Cumulative solves" || p.n !== points[i - 1]?.n) && (
              <circle key={p.date} cx={x(i)} cy={y(p.n)} r="3.2" fill="#2c8f64">
                <title>
                  {p.date} · {p.n}
                </title>
              </circle>
            ),
        )}
      </svg>

      <div className="activity-axis mono-meta">
        <span>{utc(start)}</span>
        <span>{utc(end)}</span>
      </div>

      <output className="activity-output mono-meta">
        {inspect} · {metric} ·{" "}
        {(() => {
          const p = points.find((pt) => pt.date <= inspect && pt.last >= inspect);
          return p?.known && p.n !== undefined ? p.n : "No observation";
        })()}{" "}
        {period === "Week" ? "(7-day bucket)" : ""}
      </output>

      <div className="calendar-block">
        <div className="calendar-head">
          <h3>Activity calendar</h3>
          <label className="calendar-filter">
            <span>Filter</span>
            <select
              aria-label="Calendar records"
              value={heatKind}
              onChange={(e) => setHeatKind(e.target.value)}
            >
              <option value="all">All activity</option>
              {filtered.some((e) => e.firstSolve) && <option value="solves">First solves</option>}
              {[...new Set(filtered.map((e) => e.kind))].map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="heatScroll">
          <div className="heat">
            {Array.from({ length: (new Date(start).getUTCDay() + 6) % 7 }, (_, i) => (
              <i key={i} />
            ))}
            {series.map((d) => (
              <button
                type="button"
                key={d.date}
                className={d.date === inspect ? "picked" : ""}
                data-level={
                  heatItems(d.items).length
                    ? Math.min(3, heatItems(d.items).length)
                    : d.known
                      ? "0"
                      : "unknown"
                }
                title={`${d.date} · ${d.known ? `${heatItems(d.items).length} records` : "coverage unknown"}`}
                aria-label={`Inspect ${d.date}`}
                onClick={() => setSelected(d.date)}
              />
            ))}
          </div>
        </div>

        <p className="calendar-legend mono-meta">
          Outline · unknown coverage &nbsp; Neutral · confirmed zero &nbsp; Mint · recorded activity
        </p>

        <div className="day-events">
          <h4>{inspect}</h4>
          {daily.length ? (
            daily.map((e) => (
              <p key={e.platform + e.id}>
                {e.url ? (
                  <a href={e.url} target="_blank" rel="noopener noreferrer">
                    {e.title} ↗
                  </a>
                ) : (
                  e.title
                )}{" "}
                <span className="mono-meta">
                  {e.platform} · {e.result ?? e.kind}
                  {e.firstSolve ? " · first accepted" : ""}
                </span>
              </p>
            ))
          ) : (
            <p className="dossier-note">
              {covered(inspect) ? "No recorded activity on this day." : "No observation for this day."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
