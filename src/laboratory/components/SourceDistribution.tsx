import { IconArrowUpRight, IconDownload } from "../../components/Icons";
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
          <p className="mono-meta lab-eyebrow">DESKTOP APPLICATION &amp; SOURCE</p>
          <h2 id="lab-source-heading">Source distribution</h2>
        </div>
        <div className="lab-actions">
          <a
            className="ui-btn-secondary"
            href={distribution.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Source repository</span>
            <IconArrowUpRight size={15} />
          </a>
          <a className="ui-btn-secondary" href={distribution.sourceArchiveUrl}>
            <IconDownload size={15} />
            <span>Source archive (.zip)</span>
          </a>
        </div>
      </div>

      <div className="lab-dist-grid">
        <div>
          <p className="mono-meta lab-micro">PACKAGING STATUS</p>
          <p>{distribution.binaryStatus}</p>
          <p className="mono-meta lab-micro">SOURCE PROVENANCE</p>
          <p>
            Ported from <code>snyrxm/snowflake</code> at commit{" "}
            <a
              href={`${distribution.repoUrl}/tree/${sourceCommit}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <code>{sourceCommit.slice(0, 7)}</code> ↗
            </a>
            .
          </p>
          <p className="mono-meta lab-micro">RUNTIME &amp; VERIFIED ENVIRONMENTS</p>
          <p>{distribution.pythonRequirement}</p>
          <ul className="lab-list">
            {distribution.verifiedOs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mono-meta lab-micro">PYTHON DEPENDENCIES</p>
          <ul className="lab-list">
            {distribution.dependencies.map((dep) => (
              <li key={dep}>
                <code>{dep}</code>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mono-meta lab-micro">LOCAL INSTALLATION (FROM SOURCE)</p>
          <pre className="lab-code">{distribution.installCommands.join("\n")}</pre>
          <p className="mono-meta lab-micro">LAUNCHING &amp; TESTING</p>
          <pre className="lab-code">{distribution.runCommands.join("\n")}</pre>
        </div>
      </div>
    </section>
  );
}
