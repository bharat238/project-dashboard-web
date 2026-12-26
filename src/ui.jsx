import { useSyncExternalStore } from "react";
import { live } from "./lib.js";

const ICON = {
  overview: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>,
  plan: <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />,
  docs: <path d="M7 3h7l5 5v13H7zM14 3v5h5" />,
  guide: <path d="M4 5h16v11H9l-5 4z" />,
  team: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3 5v1" /></>,
  tools: <path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.6 2.6-2.4-.6-.6-2.4z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  settings: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  out: <path d="M7 17L17 7M9 7h8v8" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  next: <path d="M5 12h14M13 6l6 6-6 6" />,
};
export const Icon = ({ n }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">{ICON[n]}</svg>;
export const Bar = ({ pct }) => <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + "%" }} /></div>;
export const initials = (n = "") => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
export const Avatar = ({ name, lg }) => <span className={`av ${lg ? "lg" : ""}`} aria-hidden="true">{initials(name)}</span>;
export const Go = ({ href, label }) => <a className="go" href={href} aria-label={label} title={label}><Icon n="out" /></a>;
export const Card = ({ title, note, go, action, className = "", children }) => (
  <section className={`card ${className}`}>
    {title && <header className="card-head"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}{go && <Go href={go[0]} label={go[1]} />}</header>}
    {children}
  </section>
);
export const PageHead = ({ title, note, children }) => (
  <header className="pagehead"><div><h1>{title}</h1>{note && <p>{note}</p>}</div>{children}</header>
);
export const Box = ({ on, onClick, label }) => (
  <button role="checkbox" aria-checked={on} aria-label={label} onClick={onClick} className="box">
    {on && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg>}
  </button>
);
export const Who = ({ p, v, on, empty = "Unassigned" }) => (
  <select className="sel" value={v || ""} onChange={(e) => on(e.target.value)} aria-label="Owner">
    <option value="">{empty}</option>
    {live(p.members).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
  </select>
);

const themeSub = (f) => { addEventListener("pm-theme", f); return () => removeEventListener("pm-theme", f); };
const themeNow = () => document.documentElement.dataset.theme || "light";
export function useTheme() {
  const t = useSyncExternalStore(themeSub, themeNow);
  const set = (n) => { document.documentElement.dataset.theme = n; try { localStorage.setItem("pm-theme", n); } catch {} dispatchEvent(new Event("pm-theme")); };
  return [t, () => set(t === "dark" ? "light" : "dark"), set];
}
export function ThemeToggle() {
  const [t, flip] = useTheme();
  return <button className="round" onClick={flip} aria-label={t === "dark" ? "Switch to light theme" : "Switch to dark theme"}><Icon n={t === "dark" ? "sun" : "moon"} /></button>;
}
