import { Link } from "react-router-dom";
import Brand from "./Brand";

export const REPO_URL = "https://github.com/gregory-bot/case-study-ami";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Brand />
            <p style={{ marginTop: 14, maxWidth: 420 }}>
              Metric definitions, tested dbt datasets, a self-service dashboard and the funder answer for the
              Women &amp; Youth Enterprise Programme.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/findings">Findings for the funder</Link>
            <Link to="/docs">Documentation</Link>
          </div>
          <div>
            <h4>Downloads</h4>
            <a href="/files/submission_overview.pdf">Submission overview (PDF)</a>
            <a href="/files/funder_summary.pdf">Funder summary (PDF)</a>
            <a href="/files/presentation.pdf">Presentation (PDF)</a>
            <a href="/files/presentation.pptx">Presentation (PowerPoint)</a>
            <a href={REPO_URL} target="_blank" rel="noreferrer">Source code on GitHub</a>
          </div>
        </div>
        <p className="footer__legal">
          Independent case study prepared for the African Management Institute recruitment process. Not an official AMI
          website. All data is synthetic: IDs, values and the programme are invented. Design inspired by AMI's public
          visual style.
        </p>
      </div>
    </footer>
  );
}
