import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { TYPES, ROLE_TIPS, buildProject, newCode } from "./templates.js";
import { merge } from "./merge.js";

const now = () => Date.now();
const uid = () => Math.random().toString(36).slice(2, 9);
const live = (a) => (a || []).filter((x) => !x.del).sort((x, y) => x.o - y.o);
const patch = (list, id, ch) => { const x = list.find((i) => i.id === id); if (x) Object.assign(x, ch, { u: now() }); };
const add = (list, item) => list.push({ ...item, id: uid(), u: now(), o: Math.max(0, ...list.map((i) => i.o)) + 1 });
const drop = (list, id) => patch(list, id, { del: true });
const iso = (d = new Date()) => { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fmt = (s) => (s ? new Date(s + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
const CK = (c) => `pm-cache-${c}`;
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
const STATUS = [["todo", "Not started"], ["writing", "Writing"], ["review", "In review"], ["done", "Done"]];

/* ---------- data hook: local first, shared through /api/project ---------- */
function useProject(code) {
  const read = () => { try { return JSON.parse(localStorage.getItem(CK(code))); } catch { return null; } };
  const [p, setP] = useState(read);
  const [status, setStatus] = useState("connecting");
  const ref = useRef(p);
  const timer = useRef(null);
  const busy = useRef(false);
  const keep = (v) => { ref.current = v; setP(v); try { localStorage.setItem(CK(code), JSON.stringify(v)); } catch {} };
  const url = `/api/project?code=${code}`;

  const push = useCallback(async () => {
    busy.current = true;
    try {
      const r = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ project: ref.current }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
      keep(merge(ref.current, (await r.json()).project)); setStatus("live");
    } catch (e) { setStatus("offline:" + (e.message || "")); }
    finally { busy.current = false; }
  }, [code]);

  const pull = useCallback(async () => {
    if (busy.current || timer.current || document.visibilityState === "hidden") return;
    try {
      const r = await fetch(url);
      if (r.status === 404) { if (ref.current) push(); else setStatus("missing"); return; }
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
      const m = merge(ref.current, (await r.json()).project);
      if (JSON.stringify(m) !== JSON.stringify(ref.current)) keep(m);
      setStatus("live");
    } catch (e) { setStatus("offline:" + (e.message || "")); }
  }, [code, push]);

  useEffect(() => {
    ref.current = read(); setP(ref.current); setStatus("connecting");
    pull();
    const t = setInterval(pull, 8000);
    const v = () => document.visibilityState === "visible" && pull();
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [code]);

  const edit = useCallback((fn) => {
    if (!ref.current) return;
    const d = structuredClone(ref.current);
    fn(d); // edits change d in place
    keep(d);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; push(); }, 600);
  }, [push]);

  return { p, status, edit };
}

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, "").split("/");
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { setR(read()); window.scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return r;
}

/* ---------- small pieces ---------- */
const Bar = ({ pct }) => <div className="bar" role="progressbar" aria-valuenow={pct}><i style={{ width: pct + "%" }} /></div>;
const Section = ({ title, note, action, children }) => (
  <section className="sec"><div className="sec-head"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</div>{children}</section>
);
const Box = ({ on, onClick, label }) => (
  <button role="checkbox" aria-checked={on} aria-label={label} onClick={onClick} className="box">
    {on && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg>}
  </button>
);
const Who = ({ p, v, on, empty = "Unassigned" }) => (
  <select className="sel" value={v || ""} onChange={(e) => on(e.target.value)} aria-label="Owner">
    <option value="">{empty}</option>
    {live(p.members).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
  </select>
);

/* ---------- icons and mobile bottom navigation ---------- */
const ICON = {
  overview: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  plan: <path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />,
  docs: <path d="M7 3h7l5 5v13H7zM14 3v5h5" />,
  guide: <path d="M4 5h16v11H9l-5 4z" />,
  more: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  team: <path d="M16 20v-2a4 4 0 0 0-8 0v2M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />,
  tools: <path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.6 2.6-2.4-.6-.6-2.4z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  settings: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6" />,
};
const Icon = ({ n }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">{ICON[n]}</svg>;

const themeSub = (f) => { addEventListener("pm-theme", f); return () => removeEventListener("pm-theme", f); };
const themeNow = () => document.documentElement.dataset.theme || "light";
function useTheme() {
  const t = useSyncExternalStore(themeSub, themeNow);
  const flip = () => { const n = t === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; try { localStorage.setItem("pm-theme", n); } catch {} dispatchEvent(new Event("pm-theme")); };
  return [t, flip];
}
function ThemeToggle() {
  const [t, flip] = useTheme();
  return <button className="themebtn" onClick={flip} aria-label={t === "dark" ? "Switch to light theme" : "Switch to dark theme"} title={t === "dark" ? "Light theme" : "Dark theme"}><Icon n={t === "dark" ? "sun" : "moon"} /></button>;
}
function ThemeRow() {
  const [t, flip] = useTheme();
  return <button className="themerow" onClick={flip}><Icon n={t === "dark" ? "sun" : "moon"} />{t === "dark" ? "Switch to light theme" : "Switch to dark theme"}</button>;
}

function BottomNav({ p, edit, code, view }) {
  const [pop, setPop] = useState(false);
  const timer = useRef(null);
  const long = useRef(false);
  const main = [["overview", "Home"], ["plan", "Plan"], ["docs", "Documents"], ["guide", "Guide"]];
  useEffect(() => setPop(false), [view]);
  const stop = () => clearTimeout(timer.current);
  // Press and hold the Plan tab to jump to a phase, like long press on Projects in the Claude app.
  const press = (k) => k !== "plan" ? {} : {
    onPointerDown: () => { long.current = false; timer.current = setTimeout(() => { long.current = true; setPop(true); navigator.vibrate?.(10); }, 450); },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onClick: (e) => { if (long.current) { e.preventDefault(); long.current = false; } },
    onContextMenu: (e) => e.preventDefault(),
  };
  const jump = (id) => { sessionStorage.setItem("pm-sel", id); window.dispatchEvent(new Event("pm-sel")); location.hash = `#/${code}/plan`; setPop(false); };
  return (<>
    <nav className="bnav" aria-label="Main">
      {main.map(([k, l]) => <a key={k} href={`#/${code}/${k}`} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined} {...press(k)}><Icon n={k} /><span className="lbl">{l}</span></a>)}
    </nav>
    {pop && (<div className="sheet-bg" onClick={() => setPop(false)}>
      <div className="pop" role="menu" aria-label="Jump to a phase" onClick={(e) => e.stopPropagation()}>
        <p className="pop-title">Jump to a phase</p>
        {stats(p).phases.map((ph) => <button key={ph.id} role="menuitem" onClick={() => jump(ph.id)}><span>{ph.name}</span><small>{ph.done}/{ph.total}</small></button>)}
        <button className="pop-add" role="menuitem" onClick={() => { edit((d) => add(d.phases, { name: "New phase", why: "", start: iso(), end: iso() })); setPop(false); location.hash = `#/${code}/plan`; }}>New phase</button>
      </div></div>)}
  </>);
}

function MenuDrawer({ p, code, view, open, onClose, label, ok }) {
  if (!open) return null;
  const nav = [["overview", "Overview"], ["plan", "Plan"], ["docs", "Documents"], ["guide", "Guide"], ["team", "Team"], ["tools", "Tools"], ["settings", "Settings"]];
  return (
    <div className="drawer-bg" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
        <a className="brand" href={`#/${code}/overview`} onClick={onClose}>{p.meta.title}<span>{TYPES[p.meta.type]?.label}</span></a>
        <nav aria-label="All pages">
          {nav.map(([k, l]) => <a key={k} href={`#/${code}/${k}`} onClick={onClose} className={view === k ? "on" : ""}><Icon n={k} />{l}</a>)}
        </nav>
        <div className="drawer-foot"><ThemeRow /><span className={`sync ${ok ? "live" : ""}`}>{label}</span></div>
      </aside>
    </div>);
}

/* ---------- app shell ---------- */
export default function App() {
  const [code, view = "overview"] = useRoute();
  useEffect(() => { if (!code) { const l = localStorage.getItem("pm-last"); if (l) location.hash = `#/${l}/overview`; } }, [code]);
  if (!code) return <Home />;
  return <Workspace key={code} code={code} view={view} />;
}

function Workspace({ code, view }) {
  const { p, status, edit } = useProject(code);
  const [me, setMe] = useState(() => localStorage.getItem("pm-me") || "");
  const [menu, setMenu] = useState(false);
  useEffect(() => { localStorage.setItem("pm-last", code); }, [code]);
  if (!p) return (
    <div className="shell"><section className="sec"><div className="card hero">
      <h1>{status === "missing" ? "Project not found." : "Opening your project."}</h1>
      <p className="lede">{status === "missing" ? "Check the link, or start a new project." : "One moment."}</p>
      <p style={{ marginTop: 16 }}><a className="btn" href="#/new" onClick={() => localStorage.removeItem("pm-last")}>Start a new project</a></p>
    </div></section></div>
  );
  const nav = [["overview", "Overview"], ["plan", "Plan"], ["docs", "Documents"], ["guide", "Guide"], ["team", "Team"], ["tools", "Tools"], ["settings", "Settings"]];
  const ok = status === "live";
  const label = ok ? "Live, shared with team" : status === "connecting" ? "Connecting" : "Not synced, saved on this device" + (status.startsWith("offline:") && status.length > 8 ? ": " + status.slice(8) : "");
  const pct = stats(p).pct;
  const Who = (
    <select className="sel" value={me} onChange={(e) => { setMe(e.target.value); localStorage.setItem("pm-me", e.target.value); }} aria-label="You are">
      <option value="">Your name</option>{live(p.members).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>);
  return (
    <div className="app">
      <aside className="side">
        <a className="brand" href={`#/${code}/overview`}>{p.meta.title}<span>{TYPES[p.meta.type]?.label}</span></a>
        <nav aria-label="Pages">
          {nav.map(([k, l]) => <a key={k} href={`#/${code}/${k}`} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined}><Icon n={k} />{l}</a>)}
        </nav>
        <div className="side-foot">
          <div className="mini"><div className="mini-top"><span>Project complete</span><b>{pct}%</b></div><Bar pct={pct} /></div>
          <div className="who"><span>You are</span>{Who}</div>
          <div className="foot-row"><span className={`sync ${ok ? "live" : ""}`}>{label}</span><ThemeToggle /></div>
        </div>
      </aside>
      <div className="shell">
        <header className="top">
          <button className="themebtn menubtn" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="menu" /></button>
          <a className="brand" href={`#/${code}/overview`}>{p.meta.title}<span>{TYPES[p.meta.type]?.label}</span></a>
          <div className="who">{Who}</div>
        </header>
        <p className={`sync m ${ok ? "live" : ""}`}>{label}</p>
        <main key={view} className="page">
          {view === "plan" ? <Plan {...{ p, edit, me, code }} />
            : view === "team" ? <Team {...{ p, edit }} />
            : view === "docs" ? <Docs {...{ p, edit }} />
            : view === "tools" ? <Tools {...{ p, edit }} />
            : view === "guide" ? <Guide {...{ p, code, me }} />
            : view === "settings" ? <Settings {...{ p, edit, code }} />
            : <Overview {...{ p, code }} />}
        </main>
      </div>
      <BottomNav {...{ p, edit, code, view }} />
      <MenuDrawer {...{ p, code, view, ok, label }} open={menu} onClose={() => setMenu(false)} />
    </div>
  );
}

/* ---------- derived numbers ---------- */
function stats(p) {
  const tasks = live(p.tasks), today = iso();
  const done = tasks.filter((t) => t.done).length;
  const phases = live(p.phases).map((ph) => {
    const ts = tasks.filter((t) => t.phase === ph.id);
    const d = ts.filter((t) => t.done).length;
    return { ...ph, total: ts.length, done: d, pct: ts.length ? Math.round((d / ts.length) * 100) : 0 };
  });
  const cur = phases.find((x) => x.total > x.done) || phases[phases.length - 1];
  const docs = live(p.docs);
  return { tasks, today, done, total: tasks.length, pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0, phases, cur,
    overdue: tasks.filter((t) => !t.done && t.due && t.due < today).length,
    docsDone: docs.filter((d) => d.status === "done").length, docsTotal: docs.length,
    daysLeft: Math.ceil((new Date(p.meta.deadline) - new Date(today)) / 864e5) };
}

/* ---------- Overview ---------- */
function Overview({ p, code }) {
  const s = stats(p);
  const next = s.tasks.filter((t) => !t.done && t.phase === s.cur?.id).slice(0, 3);
  const mem = live(p.members);
  const recent = s.tasks.filter((t) => t.done && t.at).sort((x, y) => y.at - x.at).slice(0, 5);
  return (<>
    <Section title="Progress" note="Where your project stands today.">
      <div className="card hero">
        <h1>{s.daysLeft > 0 ? `${s.daysLeft} days to submission.` : s.daysLeft === 0 ? "Submission day." : "Deadline passed."}</h1>
        <p className="lede">{s.done} of {s.total} tasks done ({s.pct}%). Current phase: {s.cur?.name.replace(/^\d+\.\s*/, "")}.</p>
        <div className="strip" aria-label="Progress of each phase">
          {s.phases.map((ph) => <div key={ph.id} className={`col ${ph.id === s.cur?.id ? "now" : ""}`} title={`${ph.name}: ${ph.done}/${ph.total}`}><b style={{ height: ph.pct + "%" }} /></div>)}
        </div>
        <div className="strip-cap"><span>Phase 1</span><span>One column is one phase</span><span>Phase {s.phases.length}</span></div>
      </div>
      <div className="grid stats">
        <div className="card stat"><strong>{s.pct}%</strong><span>Project complete</span></div>
        <div className="card stat"><strong>{s.done}<small>/{s.total}</small></strong><span>Tasks done</span></div>
        <div className="card stat"><strong>{s.overdue}</strong><span>Tasks overdue</span></div>
        <div className="card stat"><strong>{s.docsDone}<small>/{s.docsTotal}</small></strong><span>Documents done</span></div>
      </div>
    </Section>

    <div className="split"><div>
    <Section title="Do this next" note="Your next steps in the current phase.">
      <div className="card">
        {next.length ? <ul className="checks flat">{next.map((t) => <li key={t.id}><span className="txt">{t.title}<small>{fmt(t.due) && `Due ${fmt(t.due)}`}</small></span><a className="chip" href={`#/${code}/guide`} onClick={() => sessionStorage.setItem("pm-prefill", `How do I do this step: "${t.title}"? I do not know where to start.`)}>Ask the guide</a></li>)}</ul>
          : <p className="empty">All tasks are done. Check the Documents page, then submit.</p>}
        {s.cur && <p className="learn"><span>Why this phase</span>{s.cur.why}</p>}
        <p style={{ marginTop: 12 }}><a className="btn" href={`#/${code}/plan`}>Open the full plan</a></p>
      </div>
    </Section>

    <Section title="Phases" note="Open the Plan page to edit tasks and dates.">
      <div className="grid cols-auto tight">
        {s.phases.map((ph) => (
          <article key={ph.id} className="card mile">
            <div className="mile-top"><span className="tag">{ph.id === s.cur?.id ? "Current" : ph.pct === 100 ? "Done" : "Later"}</span><span className="when">{fmt(ph.start)} to {fmt(ph.end)}</span></div>
            <h3>{ph.name.replace(/^\d+\.\s*/, "")}</h3><Bar pct={ph.pct} /><div className="mile-pct">{ph.done}/{ph.total} tasks</div>
          </article>))}
      </div>
    </Section>

    </div><div>
    <Section title="Team" note="Who is doing what.">
      <div className="grid cols3">
        {mem.map((m) => { const mine = s.tasks.filter((t) => t.assignee === m.id); const d = mine.filter((t) => t.done).length;
          return (<article key={m.id} className="card member">
            <header><div><h3>{m.name}</h3><p className="role">{m.role || "No role yet"}</p></div><span className="count">{d}<small>/{mine.length}</small></span></header>
            <Bar pct={mine.length ? Math.round((d / mine.length) * 100) : 0} />
            <p className="role">{mine.length ? `${mine.length - d} tasks left` : "No tasks assigned yet. Assign tasks on the Plan page."}</p>
          </article>); })}
      </div>
    </Section>
    <Section title="Recently done" note="Latest finished tasks.">
      <div className="card">{recent.length ? <ul className="feed">{recent.map((t) => <li key={t.id}><b>{mem.find((m) => m.id === t.by)?.name || "Team"}</b><span>{t.title}</span><time>{ago(t.at)}</time></li>)}</ul> : <p className="empty">Nothing done yet. Tick your first task on the Plan page.</p>}</div>
    </Section>
    <Section title="Documents" note="What you must submit.">
      <div className="card"><ul className="dsum">{STATUS.map(([k, l]) => <li key={k}><span>{l}</span><b>{live(p.docs).filter((d) => d.status === k).length}</b></li>)}</ul>
        <p style={{ marginTop: 12 }}><a className="btn" href={`#/${code}/docs`}>Open documents</a></p></div>
    </Section>
    </div></div>
  </>);
}

/* ---------- Plan ---------- */
function Plan({ p, edit, me, code }) {
  const s = stats(p);
  const [sel, setSelect] = useState(() => sessionStorage.getItem("pm-sel"));
  const setSel = (id) => { sessionStorage.setItem("pm-sel", id); setSelect(id); };
  useEffect(() => { const f = () => setSelect(sessionStorage.getItem("pm-sel")); addEventListener("pm-sel", f); return () => removeEventListener("pm-sel", f); }, []);
  const [openOnly, setOpenOnly] = useState(false);
  const cur = s.phases.find((x) => x.id === sel) || s.cur || s.phases[0];
  return (
    <Section title="Plan" note="Pick a phase, then tick its tasks. Everything can be renamed, moved, deleted or added."
      action={<button className="ghost" onClick={() => setOpenOnly(!openOnly)}>{openOnly ? "Show finished tasks" : "Hide finished tasks"}</button>}>
      <div className="planwrap">
        <div className="rail" aria-label="Phases">
          {s.phases.map((ph) => (
            <button key={ph.id} className={`ri ${ph.id === cur?.id ? "on" : ""}`} onClick={() => setSel(ph.id)} aria-pressed={ph.id === cur?.id}>
              <span className="rn">{ph.name}</span>
              <span className="rd">{fmt(ph.start)} to {fmt(ph.end)}</span>
              <Bar pct={ph.pct} />
              <span className="rc">{ph.done}/{ph.total}{ph.id === s.cur?.id ? ", now" : ""}</span>
            </button>))}
          <button className="ri add" onClick={() => edit((d) => add(d.phases, { name: "New phase", why: "", start: iso(), end: iso() }))}>Add a phase</button>
        </div>
        {cur && <PhaseCard key={cur.id} {...{ ph: cur, p, edit, me, code, openOnly, isCur: cur.id === s.cur?.id }} />}
      </div>
    </Section>);
}

function PhaseCard({ ph, p, edit, me, code, openOnly, isCur }) {
  const [open, setOpen] = useState(isCur);
  const [nt, setNt] = useState("");
  const [ed, setEd] = useState(false);
  const tasks = live(p.tasks).filter((t) => t.phase === ph.id);
  const tips = live(p.tips).filter((t) => t.phase === ph.id);
  const list = openOnly ? tasks.filter((t) => !t.done) : tasks;
  const tk = (id, ch) => edit((d) => patch(d.tasks, id, ch));
  return (
    <div className="card pd">
      <div className="pd-head">
        <div><h3>{ph.name}{isCur && <em className="now-tag">current</em>}</h3><span className="dd">{fmt(ph.start)} to {fmt(ph.end)}</span></div>
        <div className="day-side"><span className="dc">{ph.done}/{ph.total} tasks</span><Bar pct={ph.pct} /></div>
      </div>
      <div className="pbody">
        {ed ? (<>
        <div className="frow">
          <input className="in" value={ph.name} onChange={(e) => edit((d) => patch(d.phases, ph.id, { name: e.target.value }))} aria-label="Phase name" />
          <input className="in date" type="date" value={ph.start} onChange={(e) => edit((d) => patch(d.phases, ph.id, { start: e.target.value }))} aria-label="Start" />
          <input className="in date" type="date" value={ph.end} onChange={(e) => edit((d) => patch(d.phases, ph.id, { end: e.target.value }))} aria-label="End" />
          <button className="x" onClick={() => confirm("Delete this phase and its tasks?") && edit((d) => { drop(d.phases, ph.id); d.tasks.filter((t) => t.phase === ph.id).forEach((t) => drop(d.tasks, t.id)); })} aria-label="Delete phase">Delete</button>
        </div>
        <textarea className="in area" rows={2} value={ph.why || ""} placeholder="Why this phase matters" onChange={(e) => edit((d) => patch(d.phases, ph.id, { why: e.target.value }))} />
        <h4>Things to consider</h4>
        <ul className="tips">{tips.map((t) => (<li key={t.id}><input className="in" value={t.text} onChange={(e) => edit((d) => patch(d.tips, t.id, { text: e.target.value }))} aria-label="Tip" /><button className="x" onClick={() => edit((d) => drop(d.tips, t.id))} aria-label="Delete tip">x</button></li>))}</ul>
        <button className="chip" onClick={() => edit((d) => add(d.tips, { phase: ph.id, text: "New thing to consider" }))}>Add a tip</button>
        </>) : (<>
          {ph.why && <p className="why">{ph.why}</p>}
          {tips.length > 0 && <ul className="tips plain">{tips.map((t) => <li key={t.id}>{t.text}</li>)}</ul>}
        </>)}
        <div className="tmeta"><button className="edit" style={{ marginLeft: 0 }} onClick={() => setEd(!ed)}>{ed ? "Done editing" : "Edit phase details"}</button></div>
        <h4>Tasks</h4>
      </div>
      <ul className="checks">
        {list.map((t) => <TaskRow key={t.id} {...{ t, p, edit, me, code }} />)}
      </ul>
      <form className="addrow" onSubmit={(e) => { e.preventDefault(); if (!nt.trim()) return; edit((d) => add(d.tasks, { phase: ph.id, title: nt.trim(), assignee: "", due: ph.end, done: false })); setNt(""); }}>
        <input className="in" value={nt} onChange={(e) => setNt(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task" />
        <button className="solid" type="submit">Add</button>
      </form>
    </div>);
}

function TaskRow({ t, p, edit, me, code }) {
  const [open, setOpen] = useState(false);
  const owner = live(p.members).find((m) => m.id === t.assignee)?.name;
  const doneBy = live(p.members).find((m) => m.id === t.by)?.name;
  const late = !t.done && t.due && t.due < iso();
  const tk = (ch) => edit((d) => patch(d.tasks, t.id, ch));
  return (
    <li className={`trow ${t.done ? "done" : ""}`}>
      <Box on={t.done} label={t.title} onClick={() => tk({ done: !t.done, by: t.done ? "" : me, at: t.done ? 0 : now() })} />
      <div className="tmain">
        <button className="tt" onClick={() => setOpen(!open)} aria-expanded={open}>{t.title}</button>
        <div className="tline">
          {owner && <span className="pill">{owner}</span>}
          {t.due && <span className={`pill ${late ? "late" : ""}`}>{late ? "Overdue, " : "Due "}{fmt(t.due)}</span>}
          {t.done && doneBy && <span className="pill soft">Done by {doneBy}</span>}
          <button className="edit" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button>
        </div>
        {open && (
          <div className="tedit">
            <input className="in boxed" value={t.title} onChange={(e) => tk({ title: e.target.value })} aria-label="Task" />
            <div className="tmeta">
              <Who p={p} v={t.assignee} on={(v) => tk({ assignee: v })} />
              <input className="in boxed date" type="date" value={t.due || ""} onChange={(e) => tk({ due: e.target.value })} aria-label="Due date" />
            </div>
            <div className="tmeta">
              <a className="chip" href={`#/${code}/guide`} onClick={() => sessionStorage.setItem("pm-prefill", `How do I do this step: "${t.title}"? I do not know where to start.`)}>Ask the guide</a>
              <button className="x" onClick={() => edit((d) => drop(d.tasks, t.id))}>Delete task</button>
            </div>
          </div>)}
      </div>
    </li>);
}

/* ---------- Team ---------- */
function Team({ p, edit }) {
  const s = stats(p);
  return (<Section title="Team" note="Names and roles. Give every task one owner so nothing is forgotten.">
    <div className="grid cols3">
      {live(p.members).map((m) => { const mine = s.tasks.filter((t) => t.assignee === m.id); const d = mine.filter((t) => t.done).length;
        return (<article key={m.id} className="card member">
          <input className="in big" value={m.name} onChange={(e) => edit((x) => patch(x.members, m.id, { name: e.target.value }))} aria-label="Name" />
          <input className="in" list="roles" value={m.role} placeholder="Role, for example Developer" onChange={(e) => edit((x) => patch(x.members, m.id, { role: e.target.value }))} aria-label="Role" />
          <Bar pct={mine.length ? Math.round((d / mine.length) * 100) : 0} />
          <p className="role">{d} of {mine.length} assigned tasks done</p>
          <button className="x" onClick={() => confirm(`Remove ${m.name}? Their tasks become unassigned.`) && edit((x) => { drop(x.members, m.id); x.tasks.filter((t) => t.assignee === m.id).forEach((t) => patch(x.tasks, t.id, { assignee: "" })); })}>Remove</button>
        </article>); })}
    </div>
    <datalist id="roles">{ROLE_TIPS.map((r) => <option key={r} value={r} />)}</datalist>
    <p style={{ marginTop: 16 }}><button className="ghost" onClick={() => edit((d) => add(d.members, { name: "New member", role: "" }))}>Add a member</button></p>
    <div className="card" style={{ marginTop: 16 }}><h3>Who should do what?</h3>
      <ul className="tips plain"><li>Team Lead: keeps the plan and dates, runs the weekly meeting.</li><li>Developer: builds features. Designer: screens and diagrams.</li><li>Tester: tries to break it. Documentation: owns the report.</li><li>Everyone must be able to explain the whole project in the viva.</li></ul></div>
  </Section>);
}

/* ---------- Documents ---------- */
function Docs({ p, edit }) {
  const docs = live(p.docs); const done = docs.filter((d) => d.status === "done").length;
  const up = (id, ch) => edit((d) => patch(d.docs, id, ch));
  return (<Section title="Documents" note="Everything your college may ask for. Rename, delete or add to match your college format.">
    <div className="card" style={{ marginBottom: 16 }}><div className="row1"><strong>{done} of {docs.length} documents done</strong></div><Bar pct={docs.length ? Math.round((done / docs.length) * 100) : 0} /></div>
    <div className="stack two">
      {docs.map((d) => <DocRow key={d.id} d={d} p={p} edit={edit} />)}
    </div>
    <p style={{ marginTop: 16 }}><button className="ghost" onClick={() => edit((d) => add(d.docs, { title: "New document", status: "todo", owner: "", due: "", link: "" }))}>Add a document</button></p>
  </Section>);
}

function DocRow({ d, p, edit }) {
  const [open, setOpen] = useState(false);
  const up = (ch) => edit((x) => patch(x.docs, d.id, ch));
  const owner = live(p.members).find((m) => m.id === d.owner)?.name;
  return (
    <article className={`card doc ${d.status === "done" ? "done" : ""}`}>
      <div className="docrow">
        <button className="tt" onClick={() => setOpen(!open)} aria-expanded={open}>{d.title}</button>
        <select className={`sel st ${d.status}`} value={d.status} onChange={(e) => up({ status: e.target.value })} aria-label="Status">{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <div className="tline">
        {owner && <span className="pill">{owner}</span>}{d.due && <span className="pill">Due {fmt(d.due)}</span>}
        {/^https?:\/\//.test(d.link) && <a className="chip" href={d.link} target="_blank" rel="noreferrer">Open file</a>}
        <button className="edit" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button>
      </div>
      {open && (<div className="tedit">
        <input className="in boxed" value={d.title} onChange={(e) => up({ title: e.target.value })} aria-label="Document" />
        <div className="tmeta"><Who p={p} v={d.owner} on={(v) => up({ owner: v })} empty="No owner" /><input className="in boxed date" type="date" value={d.due} onChange={(e) => up({ due: e.target.value })} aria-label="Due" /></div>
        <input className="in boxed" value={d.link} placeholder="Paste the link to the file" onChange={(e) => up({ link: e.target.value })} aria-label="Link" />
        <div className="tmeta"><button className="x" onClick={() => edit((x) => drop(x.docs, d.id))}>Delete document</button></div>
      </div>)}
    </article>);
}

/* ---------- Tools ---------- */
function Tools({ p, edit }) {
  const up = (id, ch) => edit((d) => patch(d.tools, id, ch));
  return (<Section title="Tools" note="What to use to plan, build, deploy and write. Free options first. Edit to match what your team really uses.">
    <div className="grid cols-auto wide">
      {live(p.tools).map((t) => <ToolCard key={t.id} t={t} edit={edit} />)}
    </div>
    <p style={{ marginTop: 16 }}><button className="ghost" onClick={() => edit((d) => add(d.tools, { name: "New tool", purpose: "", link: "" }))}>Add a tool</button></p>
  </Section>);
}

function ToolCard({ t, edit }) {
  const [open, setOpen] = useState(false);
  const up = (ch) => edit((d) => patch(d.tools, t.id, ch));
  return (
    <article className="card pcard">
      <h3>{t.name}</h3><p>{t.purpose || "No description yet"}</p>
      <div className="tmeta">
        {/^https?:\/\//.test(t.link) && <a className="chip" href={t.link} target="_blank" rel="noreferrer">Open website</a>}
        <button className="edit" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button>
      </div>
      {open && (<div className="tedit">
        <input className="in boxed" value={t.name} onChange={(e) => up({ name: e.target.value })} aria-label="Tool" />
        <input className="in boxed" value={t.purpose} placeholder="What it is used for" onChange={(e) => up({ purpose: e.target.value })} aria-label="Purpose" />
        <input className="in boxed" value={t.link} placeholder="Website link" onChange={(e) => up({ link: e.target.value })} aria-label="Link" />
        <div className="tmeta"><button className="x" onClick={() => edit((d) => drop(d.tools, t.id))}>Delete tool</button></div>
      </div>)}
    </article>);
}

/* ---------- AI guide ---------- */
const ASK = ["What should I do next?", "What goes in the report?", "Which tools should we use?", "How do we split the work?", "How do I prepare for the viva?"];
function Guide({ p, code, me }) {
  const KEY = `pm-chat-${code}`;
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } });
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const end = useRef(null);
  const context = () => { const s = stats(p); const nm = (id) => live(p.members).find((m) => m.id === id)?.name || "unassigned";
    return [`Title: ${p.meta.title}`, `Type: ${TYPES[p.meta.type]?.label}`, `Deadline: ${p.meta.deadline} (${s.daysLeft} days left)`, `Team: ${live(p.members).map((m) => `${m.name} (${m.role || "no role"})`).join(", ")}`,
      `Progress: ${s.done}/${s.total} tasks, ${s.overdue} overdue, ${s.docsDone}/${s.docsTotal} documents done`, `Current phase: ${s.cur?.name}`,
      `Next tasks: ${s.tasks.filter((t) => !t.done).slice(0, 6).map((t) => `${t.title} [${nm(t.assignee)}]`).join("; ")}`,
      `Documents not done: ${live(p.docs).filter((d) => d.status !== "done").map((d) => d.title).slice(0, 8).join("; ")}`].join("\n"); };
  const send = async (q) => {
    const t = (q ?? text).trim(); if (!t || busy) return;
    const next = [...msgs, { role: "user", content: t }]; setMsgs(next); setText(""); setBusy(true); setErr("");
    try {
      const r = await fetch("/api/guide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, messages: next, context: context() }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Guide error " + r.status);
      const all = [...next, { role: "assistant", content: j.text }]; setMsgs(all); localStorage.setItem(KEY, JSON.stringify(all.slice(-30)));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  useEffect(() => { const pre = sessionStorage.getItem("pm-prefill"); if (pre) { sessionStorage.removeItem("pm-prefill"); send(pre); } }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);
  return (<Section title="Guide" note="Your personal project guide. It tells you what to do next and why. It does not write your project for you."
    action={msgs.length > 0 && <button className="ghost" onClick={() => { setMsgs([]); localStorage.removeItem(KEY); }}>Clear chat</button>}>
    <div className="card chat">
      {msgs.length === 0 && <div className="intro"><p>Ask anything about doing your project. For example:</p><div className="chips">{ASK.map((a) => <button key={a} className="ghost" onClick={() => send(a)}>{a}</button>)}</div></div>}
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={`msg ${m.role}`}><span className="who2">{m.role === "user" ? (live(p.members).find((x) => x.id === me)?.name || "You") : "Guide"}</span><div className="bub">{m.content}</div></div>)}
        {busy && <div className="msg assistant"><span className="who2">Guide</span><div className="bub">Thinking.</div></div>}<div ref={end} /></div>
      {err && <p className="nudge" role="alert">{err}</p>}
      <form className="addrow" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input className="in" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the guide" aria-label="Ask the guide" maxLength={1500} />
        <button className="solid" type="submit" disabled={busy}>Send</button>
      </form>
    </div></Section>);
}

/* ---------- Settings ---------- */
function Settings({ p, edit, code }) {
  const link = `${location.origin}/#/${code}/overview`;
  const [ok, setOk] = useState(false);
  const m = (ch) => edit((d) => { d.meta = { ...d.meta, ...ch, u: now() }; });
  const F = ({ l, k, type = "text" }) => (<label className="field"><span>{l}</span><input className="in" type={type} value={p.meta[k] || ""} onChange={(e) => m({ [k]: e.target.value })} /></label>);
  return (<>
    <Section title="Project details" note="Change anything, any time.">
      <div className="card form"><F l="Project title" k="title" /><label className="field"><span>Project type</span><select className="sel" value={p.meta.type} onChange={(e) => m({ type: e.target.value })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
        <F l="Final submission date" k="deadline" type="date" /><F l="Supervisor" k="supervisor" /><F l="College or department" k="college" />
        <label className="field wide"><span>Short description</span><textarea className="in area" rows={3} value={p.meta.description || ""} onChange={(e) => m({ description: e.target.value })} /></label></div>
    </Section>
    <Section title="Share with your team" note="Anyone with this link can open and edit the project. Send it only to your team.">
      <div className="card"><p className="linkbox">{link}</p>
        <p style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="solid" onClick={async () => { try { await navigator.clipboard.writeText(link); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} }}>{ok ? "Copied" : "Copy link"}</button>
          <button className="ghost" onClick={() => { const b = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${p.meta.title || "project"}-backup.json`; a.click(); }}>Download backup</button>
          <a className="ghost" href="#/new" style={{ textDecoration: "none" }}>Start another project</a></p></div>
    </Section>
  </>);
}

/* ---------- Home: start a project ---------- */
function Home() {
  const [title, setTitle] = useState(""); const [type, setType] = useState("web");
  const [deadline, setDeadline] = useState(""); const [sup, setSup] = useState("");
  const [members, setMembers] = useState([{ name: "", role: "Team Lead" }, { name: "", role: "" }, { name: "", role: "" }]);
  const [err, setErr] = useState("");
  const min = iso(new Date(Date.now() + 30 * 864e5));
  const go = (e) => {
    e.preventDefault();
    if (!title.trim()) return setErr("Write your project title.");
    if (!deadline || deadline < min) return setErr("Pick a submission date at least 30 days from today.");
    if (!members.some((m) => m.name.trim())) return setErr("Add at least one team member.");
    const code = newCode(); const proj = buildProject({ title, type, deadline, members, supervisor: sup });
    localStorage.setItem(CK(code), JSON.stringify(proj)); localStorage.setItem("pm-last", code);
    location.hash = `#/${code}/overview`;
  };
  const setM = (i, k, v) => setMembers(members.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  return (
    <div className="shell narrow">
      <header className="top"><span className="brand">Student Project Manager<span>for final year teams</span></span><ThemeToggle /></header>
      <section className="sec"><div className="card hero">
        <h1>Know exactly what to do next in your project.</h1>
        <p className="lede">Tell us your idea and team. You get a ready plan with tasks, dates, documents, tools and a guide who explains each step. Everything is editable.</p>
      </div></section>
      <Section title="Start your project" note="Takes one minute. You can change every answer later.">
        <form className="card form" onSubmit={go}>
          <label className="field wide"><span>Project title</span><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Smart attendance system" /></label>
          <label className="field"><span>Project type</span><select className="sel" value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label className="field"><span>Final submission date</span><input className="in" type="date" min={min} value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
          <label className="field wide"><span>Supervisor (optional)</span><input className="in" value={sup} onChange={(e) => setSup(e.target.value)} /></label>
          <div className="field wide"><span>Team members and roles</span>
            {members.map((m, i) => (<div className="frow" key={i}><input className="in" value={m.name} placeholder={`Member ${i + 1} name`} onChange={(e) => setM(i, "name", e.target.value)} /><input className="in" list="roles" value={m.role} placeholder="Role" onChange={(e) => setM(i, "role", e.target.value)} /></div>))}
            <datalist id="roles">{ROLE_TIPS.map((r) => <option key={r} value={r} />)}</datalist>
            <button type="button" className="chip" onClick={() => setMembers([...members, { name: "", role: "" }])}>Add a member</button></div>
          {err && <p className="nudge wide" role="alert">{err}</p>}
          <button className="solid big wide" type="submit">Create my project plan</button>
        </form>
      </Section>
    </div>);
}
