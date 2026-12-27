import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { officeLocation, officeVisits } from "@/lib/office";
import { measurementEnabled } from "@/lib/consent";
import emblem from "@/assets/sc.svg";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Studio Legale Cosentini, homepage">
      <img src={emblem} width="74" height="44" alt="" />
      <span>Studio Legale{" "}<strong>Cosentini</strong></span>
    </Link>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <nav className="site-nav measure" aria-label="Principale"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <Brand />
      <button className="menu-toggle" ref={toggle} type="button" aria-controls="site-links"
        aria-label={open ? "Chiudi menu" : "Apri menu"} aria-expanded={open}
        onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <div id="site-links" className="site-links" data-open={open} onClick={() => setOpen(false)}>
        <NavLink to="/lo-studio">Lo Studio</NavLink>
        <a href="/#servizi">Competenze</a>
        <NavLink to="/articoli">Articoli</NavLink>
        <NavLink to="/sentenze-commentate">Sentenze</NavLink>
        <NavLink to="/contatti">Contatti</NavLink>
        <NavLink to="/consulenza" className="consult-link">Consulenza <ArrowUpRight aria-hidden /></NavLink>
      </div>
    </nav>
  );
}

// Single-use handoff between routes. Never put the answers in history or URL parameters.
export type ConsultationDraft = { current: string };
export default function SiteLayout() {
  const draft = useRef("");
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (!hash && navigationType === "PUSH") window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);

  return (
    <div className="studio-site">
      <a className="skip" href="#contenuto">Vai al contenuto</a>
      <header className="site-header"><Navigation key={pathname} /></header>
      <main id="contenuto" tabIndex={-1}><Outlet context={draft} /></main>
      <footer className="site-footer">
        <div className="measure">
          <div className="foot-cols">
            <div>
              <Brand />
              <p lang="la">Rem tene, verba sequentur</p>
            </div>
            <div>
              <h2>Sede di Napoli</h2>
              <address>{officeLocation}</address>
              <p>{officeVisits}</p>
            </div>
            <div>
              <h2>Contatti</h2>
              <a href="tel:+390817511775">081 7511775</a>
              <a href="mailto:avvocato@cosentini.it">avvocato@cosentini.it</a>
            </div>
          </div>
          <div className="foot-legal">
            <p>{"© " + new Date().getFullYear() + " Studio Legale Cosentini. Tutti i diritti riservati."}</p>
            {pathname === "/" && <a className="rank" href="https://legalrank.it/b/studio-legale-cosentini/" rel="noreferrer">Profilo su LegalRank ↗</a>}
            <div className="policy-links">
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/cookie-policy">Cookie Policy</Link>
              {measurementEnabled && <button type="button" onClick={() => window.dispatchEvent(new Event("cookie-settings"))}>Preferenze cookie</button>}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
