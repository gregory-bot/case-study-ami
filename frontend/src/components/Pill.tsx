import { Link } from "react-router-dom";

type Variant = "dark" | "coral" | "light";
interface Props { to: string; children: string; variant?: Variant; small?: boolean; external?: boolean; download?: boolean }

/** AMI-style two-tone pill button with an arrow segment. */
export default function Pill({ to, children, variant = "dark", small, external, download }: Props) {
  const className = `pill pill--${variant}${small ? " pill--small" : ""}`;
  const inner = (<><span>{children}</span><span className="arrow" aria-hidden="true">→</span></>);
  if (external || download || to.startsWith("http") || to.startsWith("/files/")) {
    return <a className={className} href={to} {...(download ? { download: "" } : {})} {...(to.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{inner}</a>;
  }
  return <Link className={className} to={to}>{inner}</Link>;
}
