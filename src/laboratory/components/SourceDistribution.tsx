import type { SourceDistributionInfo } from "../projects";

interface Props {
  distribution: SourceDistributionInfo;
  sourceCommit: string;
}

export function SourceDistribution({ distribution, sourceCommit }: Props) {
  return (
    <section className="lab-section" id="source" aria-labelledby="lab-source-heading">
      <div className="lab-section-head">
        <div>
          <p className="lab-eyebrow">DESKTOP APPLICATION & SOURCE</p>
          <h2 id="lab-source-heading">Source distribution</h2>
        </div>
        <div className="lab-actions">
          <a
            className="lab-btn"
            href={distribution.repoUrl}
            target="_blank"
            rel="noreferrer"
          >
            View source repository ↗
          </a>
          <a className="lab-btn" href={distribution.sourceArchiveUrl}>
            Download source archive (.zip) ↓
          </a>
        </div>
      </div>

      <div className="lab-dist-grid">
        <div>
          <p className="lab-micro">PACKAGING STATUS</p>
          <p>{distribution.binaryStatus}</p>
          <p className="lab-micro">SOURCE PROVENANCE</p>
          <p>
            Ported from <code>snyrxm/snowflake</code> at commit{" "}
            <a
              href={`${distribution.repoUrl}/tree/${sourceCommit}`}
              target="_blank"
              rel="noreferrer"
            >
              <code>{sourceCommit.slice(0, 7)}</code> ↗
            </a>
            .
          </p>
          <p className="lab-micro">RUNTIME & VERIFIED ENVIRONMENTS</p>
          <p>{distribution.pythonRequirement}</p>
          <ul className="lab-list">
            {distribution.verifiedOs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="lab-micro">PYTHON DEPENDENCIES</p>
          <ul className="lab-list">
            {distribution.dependencies.map((dep) => (
              <li key={dep}>
                <code>{dep}</code>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="lab-micro">LOCAL INSTALLATION (FROM SOURCE)</p>
          <pre className="lab-code">{distribution.installCommands.join("\n")}</pre>
          <p className="lab-micro">LAUNCHING & TESTING</p>
          <pre className="lab-code">{distribution.runCommands.join("\n")}</pre>
        </div>
      </div>
    </section>
  );
}
