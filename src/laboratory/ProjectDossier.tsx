import { byId } from "../core/data";
import { domainStyleFor } from "../core/domains";
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
} from "../components/Icons";
import { GallerySection } from "./components/GallerySection";
import { SourceDistribution } from "./components/SourceDistribution";
import type { LabProject } from "./projects";

interface Props {
  project: LabProject;
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export function ProjectDossier({ project, navigate, openTopic }: Props) {
  return (
    <article className="dossier-page surface-light lab-scientific-dossier">
      <div className="dossier-container">
        <nav className="dossier-crumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="dossier-back-btn"
            onClick={() => navigate(project.routes.experiment)}
          >
            <IconArrowLeft size={15} />
            <span>Back to simulator</span>
          </button>
          <span className="crumb-sep" aria-hidden="true">/</span>
          <button type="button" onClick={() => navigate("/laboratory")}>
            Projects
          </button>
          <span className="crumb-sep" aria-hidden="true">/</span>
          <span>How Snowflake Generator works</span>
        </nav>

        <header className="dossier-hero">
          <p className="mono-meta section-label">
            HOW IT WORKS · COMPUTATIONAL GEOMETRY &amp; CELLULAR AUTOMATA
          </p>
          <h1>Snowflake Generator</h1>
          <p className="dossier-lead">{project.summary}</p>

          <div className="dossier-actions">
            <button
              type="button"
              className="ui-btn-primary"
              onClick={() => navigate(project.routes.experiment)}
            >
              <span>Open Snowflake Generator</span>
              <IconArrowRight size={15} />
            </button>
            <a
              className="ui-btn-secondary"
              href={project.originalRepo}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Original Python repository</span>
              <IconArrowUpRight size={15} />
            </a>
          </div>
        </header>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION A</p>
          <h2>Overview</h2>
          <p>
            Snowflake Generator investigates geometric symmetry and diffusion-driven
            crystal morphology through three complementary simulation modes
            operating over shared normalized world coordinates:
          </p>
          <ul className="dossier-list">
            <li>
              <strong>Draw:</strong> Interactive planar polyline authoring inside a
              single fundamental sector, replicated across <em>C</em><sub>N</sub>{" "}
              rotational or <em>D</em><sub>N</sub> dihedral symmetry.
            </li>
            <li>
              <strong>Generate:</strong> Deterministic recursive branching driven by an
              unsigned 32-bit integer seed, paired child reflection, and a hard
              per-arm segment budget.
            </li>
            <li>
              <strong>Grow crystal:</strong> A Reiter-inspired hexagonal cellular
              automaton modeling vapour diffusion, receptive boundary sinks, kinetics
              anisotropy, and seeded irregularity.
            </li>
          </ul>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION B</p>
          <h2>Mathematical symmetry</h2>
          <p>
            Vector strokes live in camera-independent world coordinates. For symmetry
            order <em>N</em> ∈ [2, 12], the <em>k</em>-th rotated copy transforms
            every vertex by angle θ<sub>k</sub> = 2πk / N:
          </p>
          <pre className="dossier-equation">
{`R(θ) = [ cos θ   −sin θ ]    x' = x cos θ − y sin θ
       [ sin θ    cos θ ]    y' = x sin θ + y cos θ`}
          </pre>
          <p>
            Under dihedral reflection (<em>D</em><sub>N</sub>), each vertex reflects across
            arm axis φ aligned to <code>ARM_AXIS = π/2</code>:
          </p>
          <pre className="dossier-equation">
{`M(φ) = [ cos 2φ   sin 2φ ]
       [ sin 2φ  −cos 2φ ]`}
          </pre>
          <p>
            In Draw mode, the fundamental domain spans{" "}
            <code>θ ∈ [π/2 − π/N, π/2 + π/N]</code> (halved when reflection is
            enabled). Strokes initiated anywhere on the canvas fold into the
            primary sector while their visual copy remains directly beneath the pointer.
          </p>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION C</p>
          <h2>Procedural generation</h2>
          <p>
            Generate mode builds one canonical arm along the local <code>+x</code> axis
            using an isolated CPython-compatible MT19937 Mersenne Twister before
            revolving it across <em>N</em> copies. At each branch site{" "}
            <code>t ∈ [0.12, 0.92]</code>, four pseudo-random numbers are sampled in a
            fixed sequence even when a site does not spawn.
          </p>
          <pre className="dossier-equation">
{`child_length = parent_length × ratio × (1 − 0.75 · t) × jitter
segment_budget_per_arm <= 2,500 segments (+ up to 2 central plate edges)`}
          </pre>
          <p>
            Remaining segment budget is distributed fairly across sibling sites prior
            to recursion. Across all five verified presets (<em>Classic Snowflake</em>,{" "}
            <em>Delicate</em>, <em>Dendritic</em>, <em>Plate</em>, <em>Stellar</em>)
            at seed <code>2026</code>, browser output matches the Python reference within{" "}
            <code>1e-11</code> floating-point tolerance.
          </p>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION D</p>
          <h2>Crystal growth</h2>
          <p>
            The cellular automaton runs on axial hexagonal coordinates <code>(q, r)</code>{" "}
            with implicit <code>s = −q − r</code> and six equidistant neighbors scaled by{" "}
            <code>1 / R</code>:
          </p>
          <pre className="dossier-equation">
{`world(q, r) = ( (√3/2)·q / R, (r + q/2) / R )
u_next = u + (α / 2) · (mean_6(u) − u)
receptive_mass += (γ + u_next) · (1 + A·cos(6(φ − π/2))) · noise_field`}
          </pre>
          <p>
            Starting from background supersaturation <code>β</code> around a center
            frozen seed at <code>(0, 0)</code>, frozen cells and adjacent neighbors form
            the receptive boundary where free vapour vanishes (<code>u = 0</code>),
            driving tip instabilities at lower <code>β</code> and faceted growth plates at
            higher attachment <code>γ</code>. Growth stops cleanly when freezing reaches{" "}
            <code>R − 3</code>.
          </p>
          <div className="dossier-callout">
            <strong>Scientific scope note:</strong> This cellular automaton is a{" "}
            <strong>simplified Reiter-inspired 2D computational model</strong>—not an
            atmospheric physics simulation. It omits latent heat transport, temperature
            gradients, surface kinetics tensors, and 3D lattice staking.
          </div>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION E</p>
          <h2>Implementation architecture</h2>
          <p>
            The browser implementation mirrors the desktop Python architecture with
            zero server dependency: pure TypeScript simulation modules drive Canvas 2D
            rendering and an ES-module Web Worker using transferable typed arrays (
            <code>Float64Array</code> mass, <code>Uint8Array</code> frozen mask,{" "}
            <code>Int32Array</code> freeze step).
          </p>
          <pre className="dossier-code">
{`Python Desktop (a7ef9f8)                Browser Port (src/laboratory/snowflake/)
────────────────────────                ────────────────────────────────────────
core/geometry,symmetry,hexgrid   ──▶    engine/geometry, mirror, procedural, hexgrid, growth
NumPy Float64 + Pygame UI        ──▶    workers/growth.worker.ts (bounded <= 60 steps/batch)
Pillow PNG + SVG exporter        ──▶    Canvas 2048px PNG + SVG + validated JSON replay`}
          </pre>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION F</p>
          <h2>Validation &amp; reproducibility</h2>
          <div className="lab-table-wrap">
            <table className="lab-table">
              <thead>
                <tr>
                  <th>Verification check</th>
                  <th>Observed result</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Desktop Python suite (Codex on a7ef9f8)</td>
                  <td>172 tests passed (pytest, NumPy, Pillow, Pygame)</td>
                </tr>
                <tr>
                  <td>Browser TypeScript parity suite</td>
                  <td>38 tests passed against pinned Python reference fixtures</td>
                </tr>
                <tr>
                  <td>MT19937 seed parity</td>
                  <td>Exact CPython stream across seeds 0, 1, 2026, 48291, 2³²−1</td>
                </tr>
                <tr>
                  <td>Five procedural presets (seed 2026)</td>
                  <td>Base-arm coordinates match reference within 1e-11</td>
                </tr>
                <tr>
                  <td>Noise-free crystal growth</td>
                  <td>Mass fields within 2e-11; exact frozen cell &amp; freeze-step match</td>
                </tr>
                <tr>
                  <td>Noisy crystal growth (noise &gt; 0)</td>
                  <td>Browser uses MT19937 rather than NumPy PCG64; reproducible per browser</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION G</p>
          <h2>Known limitations</h2>
          <ul className="dossier-list">
            <li>Reiter-inspired 2D visual lattice model rather than atmospheric cloud physics.</li>
            <li>Lattice radius bounded to <code>40–280</code> cells; browser replay caps at <code>100,000</code> steps.</li>
            <li>Noisy growth differs numerically from NumPy PCG64 for the same integer seed.</li>
            <li>Draw and Generate export both PNG and SVG; Grow crystal exports 2048px PNG only.</li>
          </ul>
        </section>

        <section className="dossier-section">
          <p className="mono-meta section-label">SECTION H</p>
          <h2>References</h2>
          <ul className="dossier-list">
            <li>
              Reiter, C. A. (2005).{" "}
              <em>A local cellular model for snow crystal growth</em>. Chaos, Solitons &amp;
              Fractals, 23(4), 1111–1119.
            </li>
            <li>
              Desktop Python source:{" "}
              <a
                href={`${project.originalRepo}/tree/${project.sourceCommit}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                github.com/snyrxm/snowflake ({project.sourceCommit.slice(0, 7)}) ↗
              </a>
            </li>
            <li>Reproducible browser specimens &amp; parity fixtures stored under `public/laboratory/snowflake/`.</li>
          </ul>
        </section>

        <GallerySection specimens={project.specimens} includeImportHint={false} />
        <SourceDistribution distribution={project.distribution} sourceCommit={project.sourceCommit} />

        <section className="dossier-section" aria-labelledby="dossier-atlas-links">
          <p className="mono-meta section-label">KNOWLEDGE MAP</p>
          <h2 id="dossier-atlas-links">Related topics</h2>
          <div className="lab-tags">
            {project.relatedTopicIds.map((topicId) => {
              const topic = byId.get(topicId);
              if (!topic) return null;
              const ds = domainStyleFor(topic.category);
              return (
                <button
                  type="button"
                  key={topic.id}
                  onClick={() => openTopic(topic.id, "dossier")}
                >
                  <span
                    className="domain-marker"
                    data-shape={ds.shape}
                    style={{ "--domain-color": ds.color } as React.CSSProperties}
                  />
                  <span>{topic.title}</span>
                  <IconArrowUpRight size={13} />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}
