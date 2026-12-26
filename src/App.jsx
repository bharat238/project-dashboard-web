import { useEffect, useRef, useState } from "react";
import { TYPES, ROLE_TIPS } from "./templates.js";
import { live, patch, add, drop, iso, fmt, now, stats, askGuide, short, STATUS, useProject } from "./lib.js";
import { Icon, Bar, Card, PageHead, Box, Who, Avatar, initials, ThemeToggle, useTheme } from "./ui.jsx";
import Landing from "./pages/Landing.jsx";
import Start from "./pages/Start.jsx";
import Overview from "./pages/Overview.jsx";

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, "").split("/");
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { setR(read()); window.scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return r;
}

export default function App() {
  const [code, view] = useRoute();
  if (!code) return <Landing />;
  if (code === "new") return <Start step={view} />;
  return <Workspace key={code} code={code} view={view || "overview"} />;
}

const NAV = [["overview", "Overview"], ["plan", "Plan"], ["docs", "Documents"], ["guide", "Guide"], ["team", "Team"], ["tools", "Tools"], ["settings", "Settings"]];

/* Phone navigation: a floating pill plus a quick add button. */
function BottomNav({ p, edit, code, view }) {
  const [pop, setPop] = useState("");
  const [title, setTitle] = useState("");
  const timer = useRef(null);
  const long = useRef(false);
  const s = stats(p);
  const main = [["overview", "Home"], ["plan", "Plan"], ["docs", "Docs"], ["guide", "Guide"]];
  useEffect(() => setPop(""), [view]);
  const stop = () => clearTimeout(timer.current);
  // Press and hold the Plan tab to jump to a phase.
  const press = (k) => k !== "plan" ? {} : {
    onPointerDown: () => { long.current = false; timer.current = setTimeout(() => { long.current = true; setPop("phases"); navigator.vibrate?.(10); }, 450); },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onClick: (e) => { if (long.current) { e.preventDefault(); long.current = false; } },
    onContextMenu: (e) => e.preventDefault(),
  };
  const jump = (id) => { sessionStorage.setItem("pm-sel", id); dispatchEvent(new Event("pm-sel")); location.hash = `#/${code}/plan`; setPop(""); };
  const quickAdd = (e) => { e.preventDefault(); if (!title.trim() || !s.cur) return; edit((d) => add(d.tasks, { phase: s.cur.id, title: title.trim(), assignee: "", due: s.cur.end, done: false })); setTitle(""); setPop(""); };
  return (<>
    <div className="dock">
      <nav aria-label="Main">
        {main.map(([k, l]) => <a key={k} href={`#/${code}/${k}`} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined} {...press(k)}><Icon n={k} /><span>{l}</span></a>)}
      </nav>
      {view !== "guide" && <button className="fab" aria-label="Add a task" onClick={() => setPop(pop === "task" ? "" : "task")}><Icon n="plus" /></button>}
    </div>
    {pop && (<div className="scrim" onClick={() => setPop("")}>
      <div className="pop" role="dialog" aria-label={pop === "task" ? "Add a task" : "Jump to a phase"} onClick={(e) => e.stopPropagation()}>
        {pop === "task" ? (<form onSubmit={quickAdd}>
          <p className="label">New task in {short(s.cur?.name) || "no phase"}</p>
          <div className="row"><input autoFocus className="in" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" aria-label="New task" /><button className="btn">Add</button></div>
        </form>) : (<>
          <p className="label">Jump to a phase</p>
          {s.phases.map((ph) => <button key={ph.id} className="popitem" onClick={() => jump(ph.id)}><span>{ph.name}</span><small>{ph.done}/{ph.total}</small></button>)}
          <button className="popitem" onClick={() => { edit((d) => add(d.phases, { name: "New phase", why: "", start: iso(), end: iso() })); setPop(""); location.hash = `#/${code}/plan`; }}><b>New phase</b></button>
        </>)}
      </div></div>)}
  </>);
}

const Links = ({ code, view, onClick }) => (
  <nav aria-label="Pages">{NAV.map(([k, l]) => <a key={k} href={`#/${code}/${k}`} onClick={onClick} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined}><Icon n={k} />{l}</a>)}</nav>
);

function Workspace({ code, view }) {
  const { p, status, edit } = useProject(code);
  const [me, setMe] = useState(() => localStorage.getItem("pm-me") || "");
  const [menu, setMenu] = useState(false);
  const [skip, setSkip] = useState(() => !!sessionStorage.getItem(`pm-skip-${code}`));
  const pick = (id) => { setMe(id); localStorage.setItem("pm-me", id); };
  useEffect(() => { if (p) localStorage.setItem("pm-last", code); }, [code, !!p]);
  if (!p) return (
    <div className="public flow"><div className="sheet-card card">
      <h1>{status === "missing" ? "Project not found" : status.startsWith("offline") ? "Cannot open the project" : "Opening your project"}</h1>
      <p className="sub">{status === "missing" ? "Check the link, or add a new project." : status.startsWith("offline") ? status.slice(8) : "One moment."}</p>
      <div className="row"><a className="btn" href="#/new">Add project</a><a className="btn ghost" href="#/">Home page</a></div>
    </div></div>
  );
  const members = live(p.members);
  // Teammates who open the shared link sign in by choosing their name.
  if (!skip && members.length && !members.some((m) => m.id === me)) return (
    <div className="public flow"><nav className="pnav"><a className="logo" href="#/">Student Project Manager</a><div><ThemeToggle /></div></nav>
      <div className="sheet-card card">
        <h1>Who are you?</h1><p className="sub">Sign in to {p.meta.title} by choosing your name.</p>
        {members.map((m) => <button key={m.id} className="choice" onClick={() => pick(m.id)}><Avatar name={m.name} /><span><b>{m.name}</b><small>{m.role || "No role yet"}</small></span><Icon n="next" /></button>)}
        <button className="link" onClick={() => { sessionStorage.setItem(`pm-skip-${code}`, "1"); setSkip(true); }}>I am not listed, just look around</button>
      </div></div>
  );
  const ok = status === "live";
  const label = ok ? "Live, shared with team" : status === "connecting" ? "Connecting" : "Not synced, saved on this device" + (status.length > 8 ? ": " + status.slice(8) : "");
  const pct = stats(p).pct;
  const you = (
    <select className="sel" value={me} onChange={(e) => pick(e.target.value)} aria-label="You are">
      <option value="">Your name</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>);
  const brand = (<a className="brand" href={`#/${code}/overview`}><b>{p.meta.title}</b><span>{TYPES[p.meta.type]?.label}</span></a>);
  const sync = <span className={`sync ${ok ? "live" : ""}`}>{label}</span>;
  return (
    <div className="app">
      <aside className="side">
        {brand}
        <Links code={code} view={view} />
        <div className="side-foot">
          <div className="mini"><div><span>Project complete</span><b>{pct}%</b></div><Bar pct={pct} /></div>
          <label className="field"><span>You are</span>{you}</label>
          <div className="row between">{sync}<ThemeToggle /></div>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="round" onClick={() => setMenu(true)} aria-label="Open menu"><Icon n="menu" /></button>
          {brand}{you}
        </header>
        <div className="top-sync">{sync}</div>
        <main key={view} className="page">
          {view === "plan" ? <Plan {...{ p, edit, me, code }} />
            : view === "team" ? <Team {...{ p, edit }} />
            : view === "docs" ? <Docs {...{ p, edit }} />
            : view === "tools" ? <Tools {...{ p, edit }} />
            : view === "guide" ? <Guide {...{ p, code, me }} />
            : view === "settings" ? <Settings {...{ p, edit, code }} />
            : <Overview {...{ p, code, me, edit }} />}
        </main>
      </div>
      <BottomNav {...{ p, edit, code, view }} />
      {menu && (<div className="scrim drawer-bg" onClick={() => setMenu(false)}>
        <aside className="drawer" role="dialog" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
          {brand}<Links code={code} view={view} onClick={() => setMenu(false)} />
          <div className="side-foot">{sync}<ThemeToggle /></div>
        </aside></div>)}
    </div>
  );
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
    <>
      <PageHead title="Plan" note="Pick a phase, then tick its tasks. Everything can be renamed, moved, deleted or added."><button className="btn ghost" onClick={() => setOpenOnly(!openOnly)}>{openOnly ? "Show finished tasks" : "Hide finished tasks"}</button></PageHead>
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
    </>);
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
        <button className="btn" type="submit">Add</button>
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
  return (<><PageHead title="Team" note="Names and roles. Give every task one owner so nothing is forgotten."><button className="btn" onClick={() => edit((d) => add(d.members, { name: "New member", role: "" }))}><Icon n="plus" /> Add a member</button></PageHead>
    <div className="grid cols3">
      {live(p.members).map((m) => { const mine = s.tasks.filter((t) => t.assignee === m.id); const d = mine.filter((t) => t.done).length;
        return (<article key={m.id} className="card member">
          <div className="member-top"><Avatar name={m.name} lg /><input className="in big" value={m.name} onChange={(e) => edit((x) => patch(x.members, m.id, { name: e.target.value }))} aria-label="Name" /></div>
          <input className="in" list="roles" value={m.role} placeholder="Role, for example Developer" onChange={(e) => edit((x) => patch(x.members, m.id, { role: e.target.value }))} aria-label="Role" />
          <Bar pct={mine.length ? Math.round((d / mine.length) * 100) : 0} />
          <p className="role">{d} of {mine.length} assigned tasks done</p>
          <button className="x" onClick={() => confirm(`Remove ${m.name}? Their tasks become unassigned.`) && edit((x) => { drop(x.members, m.id); x.tasks.filter((t) => t.assignee === m.id).forEach((t) => patch(x.tasks, t.id, { assignee: "" })); })}>Remove</button>
        </article>); })}
    </div>
    <datalist id="roles">{ROLE_TIPS.map((r) => <option key={r} value={r} />)}</datalist>
    <div className="card gap-top"><h2>Who should do what?</h2>
      <ul className="tips plain"><li>Team Lead: keeps the plan and dates, runs the weekly meeting.</li><li>Developer: builds features. Designer: screens and diagrams.</li><li>Tester: tries to break it. Documentation: owns the report.</li><li>Everyone must be able to explain the whole project in the viva.</li></ul></div>
  </>);
}

/* ---------- Documents ---------- */
function Docs({ p, edit }) {
  const docs = live(p.docs); const done = docs.filter((d) => d.status === "done").length;
  const up = (id, ch) => edit((d) => patch(d.docs, id, ch));
  return (<><PageHead title="Documents" note="Everything your college may ask for. Rename, delete or add to match your college format."><button className="btn" onClick={() => edit((d) => add(d.docs, { title: "New document", status: "todo", owner: "", due: "", link: "" }))}><Icon n="plus" /> Add a document</button></PageHead>
    <div className="card gap-bottom"><div className="row1"><strong>{done} of {docs.length} documents done</strong></div><Bar pct={docs.length ? Math.round((done / docs.length) * 100) : 0} /></div>
    <div className="stack two">
      {docs.map((d) => <DocRow key={d.id} d={d} p={p} edit={edit} />)}
    </div>
  </>);
}

function DocRow({ d, p, edit }) {
  const [open, setOpen] = useState(false);
  const up = (ch) => edit((x) => patch(x.docs, d.id, ch));
  const owner = live(p.members).find((m) => m.id === d.owner)?.name;
  return (
    <article className={`card doc ${d.status === "done" ? "done" : ""}`}>
      <div className="docrow">
        <button className="tt" onClick={() => setOpen(!open)} aria-expanded={open}>{d.title}</button>
        <button className="edit" onClick={() => setOpen(!open)}>{open ? "Close" : "Edit"}</button>
        <select className={`sel st ${d.status}`} value={d.status} onChange={(e) => up({ status: e.target.value })} aria-label="Status">{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      {(owner || d.due || d.link) && <div className="tline">
        {owner && <span className="pill">{owner}</span>}{d.due && <span className="pill">Due {fmt(d.due)}</span>}
        {/^https?:\/\//.test(d.link) && <a className="chip" href={d.link} target="_blank" rel="noreferrer">Open file</a>}
      </div>}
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
  return (<><PageHead title="Tools" note="What to use to plan, build, deploy and write. Free options first. Edit to match what your team really uses."><button className="btn" onClick={() => edit((d) => add(d.tools, { name: "New tool", purpose: "", link: "" }))}><Icon n="plus" /> Add a tool</button></PageHead>
    <div className="grid cols-auto wide">
      {live(p.tools).map((t) => <ToolCard key={t.id} t={t} edit={edit} />)}
    </div>
  </>);
}

function ToolCard({ t, edit }) {
  const [open, setOpen] = useState(false);
  const up = (ch) => edit((d) => patch(d.tools, t.id, ch));
  return (
    <article className="card pcard">
      <span className="badge">{initials(t.name)}</span><h3>{t.name}</h3><p>{t.purpose || "No description yet"}</p>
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
  return (<><PageHead title="Guide" note="Your personal project guide. It tells you what to do next and why. It does not write your project for you.">{msgs.length > 0 && <button className="btn ghost" onClick={() => { setMsgs([]); localStorage.removeItem(KEY); }}>Clear chat</button>}</PageHead>
    <div className="card chat">
      {msgs.length === 0 && <div className="intro"><p>Ask anything about doing your project. For example:</p><div className="chips">{ASK.map((a) => <button key={a} className="ghost" onClick={() => send(a)}>{a}</button>)}</div></div>}
      <div className="msgs">{msgs.map((m, i) => <div key={i} className={`msg ${m.role}`}><span className="who2">{m.role === "user" ? (live(p.members).find((x) => x.id === me)?.name || "You") : "Guide"}</span><div className="bub">{m.content}</div></div>)}
        {busy && <div className="msg assistant"><span className="who2">Guide</span><div className="bub">Thinking.</div></div>}<div ref={end} /></div>
      {err && <p className="nudge" role="alert">{err}</p>}
      <form className="addrow" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input className="in" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the guide" aria-label="Ask the guide" maxLength={1500} />
        <button className="btn" type="submit" disabled={busy}>Send</button>
      </form>
    </div></>);
}

/* ---------- Settings ---------- */
function Settings({ p, edit, code }) {
  const link = `${location.origin}/#/${code}/overview`;
  const [ok, setOk] = useState(false);
  const m = (ch) => edit((d) => { d.meta = { ...d.meta, ...ch, u: now() }; });
  const field = (l, k, type = "text") => (<label className="field"><span>{l}</span><input className="in" type={type} value={p.meta[k] || ""} onChange={(e) => m({ [k]: e.target.value })} /></label>);
  const [theme, , setTheme] = useTheme();
  return (<>
    <PageHead title="Settings" note="Change anything, any time." />
    <div className="bento">
      <Card className="span7" title="Project details">
        <div className="form">{field("Project title", "title")}<label className="field"><span>Project type</span><select className="sel" value={p.meta.type} onChange={(e) => m({ type: e.target.value })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          {field("Final submission date", "deadline", "date")}{field("Supervisor", "supervisor")}{field("College or department", "college")}
          <label className="field wide"><span>Short description</span><textarea className="in" rows={3} value={p.meta.description || ""} onChange={(e) => m({ description: e.target.value })} /></label></div>
      </Card>
      <div className="span5 stack">
        <Card title="Share with your team" note="Anyone with this link can open and edit the project. Send it only to your team.">
          <p className="linkbox">{link}</p>
          <div className="row">
            <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(link); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} }}>{ok ? "Copied" : "Copy link"}</button>
            <button className="btn ghost" onClick={() => { const b = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${p.meta.title || "project"}-backup.json`; a.click(); }}>Download backup</button>
          </div>
        </Card>
        <Card title="Look">
          <div className="seg">{["light", "dark"].map((t) => <button key={t} className={theme === t ? "on" : ""} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === "light" ? "Light" : "Dark"}</button>)}</div>
        </Card>
        <Card title="Another project"><div className="row"><a className="btn ghost" href="#/new">Add project</a><a className="btn ghost" href="#/">Home page</a></div></Card>
      </div>
    </div>
  </>);
}
