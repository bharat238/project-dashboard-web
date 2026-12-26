import { useSyncExternalStore } from "react";
import { live } from "./lib.js";
import { PATHS } from "./icons.js";

export const Icon = ({ n }) => <svg className="ico" viewBox="0 0 256 256" aria-hidden="true"><path d={PATHS[n]} /></svg>;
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
