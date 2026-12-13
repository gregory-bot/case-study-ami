import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import Brand from "./Brand";
import Pill from "./Pill";

export const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/findings", label: "Findings" },
  { to: "/docs", label: "Documentation" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="header">
      <div className="container header__inner">
        <Brand />
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>)}
        </nav>
        <div className="header__cta"><Pill to="/dashboard" small>Open dashboard</Pill></div>
        <button className="menu-btn" aria-label="Menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
          <i /><i /><i />
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Main">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>)}
          <Pill to="/files/funder_summary.pdf" variant="coral" small>Funder summary (PDF)</Pill>
        </nav>
      )}
    </header>
  );
}
