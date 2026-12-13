import { Link } from "react-router-dom";

/** Project wordmark: three rising bars (completion, learning, growth). Not AMI's logo. */
export default function Brand() {
  return (
    <Link to="/" className="brand" aria-label="WYE Programme Analytics, home">
      <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
      <span className="brand__text"><b>WYE Analytics</b><small>Women &amp; Youth Enterprise Programme</small></span>
    </Link>
  );
}
