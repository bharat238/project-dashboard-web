import { useEffect, useState } from "react";
import { TYPES, ROLE_TIPS, buildProject, newCode } from "../templates.js";
import { CK, iso, fmt } from "../lib.js";
import { Icon, ThemeToggle, useTheme, Avatar } from "../ui.jsx";

const STEPS = ["Project", "Sign in", "Name", "Type", "Deadline", "Team", "Settings", "Review"];
const DRAFT = { name: "", role: "Team Lead", title: "", type: "web", deadline: "", mates: [{ name: "", role: "" }, { name: "", role: "" }], supervisor: "", college: "" };
const load = () => { try { return { ...DRAFT, ...JSON.parse(sessionStorage.getItem("pm-draft")) }; } catch { return DRAFT; } };

/* One question per screen: #/new, #/new/1 ... #/new/7 */
export default function Start({ step }) {
  const n = Math.min(Math.max(Number(step) || 0, 0), STEPS.length - 1);
  const [d, setD] = useState(load);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const [theme, , setTheme] = useTheme();
  const set = (ch) => setD((x) => ({ ...x, ...ch }));
  const min = iso(new Date(Date.now() + 30 * 864e5));
  useEffect(() => { try { sessionStorage.setItem("pm-draft", JSON.stringify(d)); } catch {} }, [d]);

  const problem = (i) =>
    i === 1 && !d.name.trim() ? "Write your name." :
    i === 2 && !d.title.trim() ? "Write your project title." :
    i === 4 && (!d.deadline || d.deadline < min) ? "Pick a submission date at least 30 days from today." : "";
  const go = (i) => { setErr(""); location.hash = i ? `#/new/${i}` : "#/new"; };
  // A refresh or typed address cannot skip a required answer.
  useEffect(() => { setErr(""); for (let i = 1; i < n; i++) if (problem(i)) return void location.replace(`#/new/${i}`); }, [n]);

  const create = () => {
    const members = [{ name: d.name, role: d.role }, ...d.mates];
    const proj = buildProject({ title: d.title, type: d.type, deadline: d.deadline, members, supervisor: d.supervisor });
    proj.meta.college = d.college;
    const code = newCode();
    localStorage.setItem(CK(code), JSON.stringify(proj));
    localStorage.setItem("pm-last", code);
    localStorage.setItem("pm-me", proj.members[0].id);
    sessionStorage.removeItem("pm-draft");
    location.hash = `#/${code}/overview`;
  };
  const submit = (e) => {
    e.preventDefault();
    const m = problem(n);
    if (m) return setErr(m);
    n === STEPS.length - 1 ? create() : go(n + 1);
  };
  const open = (e) => {
    e.preventDefault();
    const code = link.trim().split("#/").pop().split("/")[0];
    if (!/^[a-z0-9]{8,24}$/.test(code)) return setErr("Paste the full project link, or the code inside it.");
    location.hash = `#/${code}/overview`;
  };
  const setMate = (i, ch) => set({ mates: d.mates.map((m, j) => (j === i ? { ...m, ...ch } : m)) });
  const roles = <datalist id="roles">{ROLE_TIPS.map((r) => <option key={r} value={r} />)}</datalist>;

  return (
    <div className="public flow">
      <nav className="pnav"><a className="logo" href="#/">Student Project Manager</a><div><ThemeToggle /></div></nav>
      <div className="steps" role="progressbar" aria-label={`Step ${n + 1} of ${STEPS.length}: ${STEPS[n]}`} aria-valuenow={n + 1} aria-valuemin={1} aria-valuemax={STEPS.length}>
        {STEPS.map((s, i) => <span key={s} className={i < n ? "done" : i === n ? "on" : ""}><i /><b>{s}</b></span>)}
      </div>

      {n === 0 ? (
        <div className="sheet-card card">
          <h1>Add a project</h1>
          <p className="sub">Start fresh, or open one your team already made.</p>
          <button className="choice" onClick={() => go(1)}><span className="badge"><Icon n="plus" /></span><span><b>Create a new project</b><small>Takes about a minute</small></span><Icon n="next" /></button>
          <form onSubmit={open} className="or">
            <label className="field"><span>Open a shared project</span>
              <span className="row"><input className="in" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the link or code" /><button className="btn ghost">Open</button></span></label>
            {err && <p className="err" role="alert">{err}</p>}
          </form>
        </div>
      ) : (
        <form className="sheet-card card" onSubmit={submit} key={n} noValidate>
          {n === 1 && <><h1>Sign in</h1><p className="sub">So your team knows who ticked what. No password needed.</p>
            <label className="field"><span>Your name</span><input autoFocus className="in xl" value={d.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" /></label>
            <label className="field"><span>Your role</span><input className="in" list="roles" value={d.role} onChange={(e) => set({ role: e.target.value })} /></label>{roles}</>}
          {n === 2 && <><h1>What is your project called?</h1><p className="sub">A working title is fine. You can change it later.</p>
            <input autoFocus className="in xl" aria-label="Project title" value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="Smart attendance system" /></>}
          {n === 3 && <><h1>What kind of project?</h1><p className="sub">This picks your build tasks and tools.</p>
            <div className="tiles" role="radiogroup" aria-label="Project type">{Object.entries(TYPES).map(([k, v]) => (
              <button type="button" role="radio" aria-checked={d.type === k} key={k} className={`tile ${d.type === k ? "on" : ""}`} onClick={() => set({ type: k })}><b>{v.label}</b><small>{v.tools.slice(0, 3).map((t) => t[0]).join(", ")}</small></button>))}</div></>}
          {n === 4 && <><h1>When do you submit?</h1><p className="sub">We work your plan backward from this date.</p>
            <input autoFocus className="in xl" type="date" aria-label="Final submission date" min={min} value={d.deadline} onChange={(e) => set({ deadline: e.target.value })} /></>}
          {n === 5 && <><h1>Who is on your team?</h1><p className="sub">Add names and roles. Leave empty if you work alone.</p>
            <div className="mate"><Avatar name={d.name} /><b>{d.name} (you)</b><span className="pill">{d.role || "No role"}</span></div>
            {d.mates.map((m, i) => (<div className="mate" key={i}><Avatar name={m.name} />
              <input className="in" value={m.name} placeholder="Teammate name" aria-label={`Teammate ${i + 1} name`} onChange={(e) => setMate(i, { name: e.target.value })} />
              <input className="in" list="roles" value={m.role} placeholder="Role" aria-label={`Teammate ${i + 1} role`} onChange={(e) => setMate(i, { role: e.target.value })} /></div>))}
            <button type="button" className="btn ghost self" onClick={() => set({ mates: [...d.mates, { name: "", role: "" }] })}><Icon n="plus" /> Add a member</button>{roles}</>}
          {n === 6 && <><h1>Project settings</h1><p className="sub">All optional.</p>
            <label className="field"><span>Supervisor</span><input autoFocus className="in" value={d.supervisor} onChange={(e) => set({ supervisor: e.target.value })} /></label>
            <label className="field"><span>College or department</span><input className="in" value={d.college} onChange={(e) => set({ college: e.target.value })} /></label>
            <div className="field"><span>Look</span><div className="seg">{["light", "dark"].map((t) => <button type="button" key={t} className={theme === t ? "on" : ""} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === "light" ? "Light" : "Dark"}</button>)}</div></div></>}
          {n === 7 && <><h1>Ready to build your plan?</h1><p className="sub">Check the details. Everything stays editable.</p>
            <dl className="review">
              {[["Project", d.title, 2], ["Type", TYPES[d.type]?.label, 3], ["Submission", `${fmt(d.deadline)} ${d.deadline.slice(0, 4)}`, 4], ["Team", [d.name, ...d.mates.map((m) => m.name)].filter((x) => x.trim()).join(", "), 5], ["Supervisor", d.supervisor || "Not set", 6]].map(([k, v, s]) =>
                <div key={k}><dt>{k}</dt><dd>{v}</dd><button type="button" className="link" onClick={() => go(s)}>Edit</button></div>)}
            </dl></>}
          {err && <p className="err" role="alert">{err}</p>}
          <div className="flow-foot">
            <button type="button" className="btn ghost" onClick={() => go(n - 1)}><Icon n="back" /> Back</button>
            <button className="btn">{n === STEPS.length - 1 ? "Create my project plan" : "Continue"} <Icon n="next" /></button>
          </div>
        </form>
      )}
    </div>);
}
